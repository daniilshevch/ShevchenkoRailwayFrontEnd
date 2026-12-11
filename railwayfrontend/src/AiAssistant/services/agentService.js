// Клієнт справжнього AI-агента (FastAPI + LangGraph): POST {AGENT_URL}/chat/stream, відповідь — SSE.
//
// Контракт той самий, що й у mockAgentService.js:
//   streamAgentReply({ messages, signal, onEvent }) -> Promise<void>
//   onEvent: { type: "status", text } | { type: "text", delta }
//
// EventSource тут не підходить: він уміє лише GET, а нам треба надіслати історію в тілі.
// Тому потік читається вручну через fetch + ReadableStream.

import { AGENT_URL } from "../aiAssistantConfig.js";
import { userAuthenticationService } from "../../../SystemUtils/UserAuthenticationService/UserAuthenticationService.js";

// Обмеження агента (див. api/chat.py): не більше 40 повідомлень, кожне непорожнє
const MAX_HISTORY_MESSAGES = 40;

// Що показати користувачу, поки агент виконує інструмент
const describeToolCall = ({ tool, args }) => {
    if (tool === "search_trains") {
        return `Шукаю поїзди ${args.from_station} → ${args.to_station}…`;
    }
    return "Шукаю інформацію…";
};

// Розбирає один SSE-блок ("event: text\ndata: {...}") у { event, data }
const parseSseBlock = (block) => {
    let event = "message";
    const dataLines = [];
    for (const line of block.split("\n")) {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        else if (line.startsWith("data:")) dataLines.push(line.slice(5).trimStart());
        // рядки, що починаються з ":", — keep-alive коментарі, ігноруємо
    }
    if (dataLines.length === 0) return null;
    return { event, data: JSON.parse(dataLines.join("\n")) };
};

const readErrorMessage = async (response) => {
    try {
        const body = await response.json();
        return typeof body.detail === "string" ? body.detail : `HTTP ${response.status}`;
    } catch {
        return `HTTP ${response.status}`;
    }
};

export async function streamAgentReply({ messages, signal, onEvent }) {
    const history = messages
        .filter((message) => message.content?.trim())
        .slice(-MAX_HISTORY_MESSAGES);

    const headers = { "Content-Type": "application/json" };
    // JWT користувача, якщо він увійшов: агент перешле його в .NET API як є
    const token = userAuthenticationService.getCurrentUser()?.token;
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(`${AGENT_URL}/chat/stream`, {
        method: "POST",
        headers,
        body: JSON.stringify({ messages: history }),
        signal,
    });
    if (!response.ok) {
        throw new Error(await readErrorMessage(response));
    }

    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value.replace(/\r\n/g, "\n");

        // Події розділені порожнім рядком; останній шматок може бути ще недочитаним
        const blocks = buffer.split("\n\n");
        buffer = blocks.pop();
        for (const block of blocks) {
            const parsed = parseSseBlock(block);
            if (!parsed) continue;
            const { event, data } = parsed;

            if (event === "tool_call") {
                onEvent({ type: "status", text: describeToolCall(data) });
            } else if (event === "text") {
                onEvent({ type: "text", delta: data.delta });
            } else if (event === "error") {
                throw new Error(data.message);
            } else if (event === "done") {
                return;
            }
            // tool_result поки не показуємо: далі тут з'являться картки поїздів
        }
    }
}
