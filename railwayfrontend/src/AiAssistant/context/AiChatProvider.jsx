import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AiChatContext } from './AiChatContext.js';
import { AI_AGENT_MOCK } from '../aiAssistantConfig.js';
import { streamAgentReply as streamRealAgentReply } from '../services/agentService.js';
import { addReservedTicket } from '../services/cartBridge.js';
import { openSitePage } from '../services/siteNavigation.js';
import { streamAgentReply as streamMockAgentReply } from '../services/mockAgentService.js';

const streamAgentReply = AI_AGENT_MOCK ? streamMockAgentReply : streamRealAgentReply;

const HISTORY_STORAGE_KEY = "aiChatHistory";
// id розмови на сервері агента: з ним агент пам'ятає попередні репліки й результати пошуку.
// Історія вище — лише для відображення (картки, тексти), агенту вона не надсилається.
const THREAD_STORAGE_KEY = "aiChatThreadId";

const loadHistory = () => {
    try {
        return JSON.parse(sessionStorage.getItem(HISTORY_STORAGE_KEY)) ?? [];
    } catch {
        return [];
    }
};

const createId = () => `${Date.now()}-${Math.random().toString(16).slice(2)}`;

// Що бачить користувач зараз: агент отримує це разом із повідомленням.
// path з query (дата пошуку, фільтр типу); агент сам розбирає відомі сторінки
const getPageContext = (pathname, search) => {
    const path = `${pathname}${search}`;
    if (pathname.endsWith("/carriages")) return { page: "carriages", path };
    if (pathname.startsWith("/search-trips")) return { page: "search-results", path };
    if (pathname.startsWith("/ticket-booking")) return { page: "booking", path };
    if (pathname.startsWith("/user-ticket-bookings")) return { page: "my-tickets", path };
    return { page: "home", path };
};

export function AiChatProvider({ children }) {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState(loadHistory);
    const [isResponding, setIsResponding] = useState(false);
    const [status, setStatus] = useState(null);
    const [threadId, setThreadId] = useState(() => sessionStorage.getItem(THREAD_STORAGE_KEY));
    const abortControllerRef = useRef(null);
    const { pathname, search } = useLocation();
    const navigate = useNavigate();

    useEffect(() => {
        // Незавершена відповідь не зберігається, щоб після перезавантаження не лишався «порожній» пузир
        const completedMessages = messages.filter((message) => !message.pending);
        sessionStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(completedMessages));
    }, [messages]);

    useEffect(() => {
        if (threadId) sessionStorage.setItem(THREAD_STORAGE_KEY, threadId);
        else sessionStorage.removeItem(THREAD_STORAGE_KEY);
    }, [threadId]);

    useEffect(() => () => abortControllerRef.current?.abort(), []);

    const updateMessage = (id, updater) => {
        setMessages((current) => current.map((message) => (message.id === id ? updater(message) : message)));
    };

    const sendMessage = useCallback(async (text) => {
        const content = text.trim();
        if (!content || isResponding) return;

        const userMessage = { id: createId(), role: "user", content };
        const assistantId = createId();
        const history = [...messages, userMessage];

        setMessages([...history, { id: assistantId, role: "assistant", content: "", trains: null, pending: true }]);
        setIsOpen(true);
        setIsResponding(true);

        const abortController = new AbortController();
        abortControllerRef.current = abortController;

        try {
            await streamAgentReply({
                // Повідомлення-помилки ("Не вдалося отримати відповідь") агенту не надсилаємо
                messages: history
                    .filter((message) => !message.error)
                    .map(({ role, content: messageContent }) => ({ role, content: messageContent })),
                threadId,
                pageContext: getPageContext(pathname, search),
                signal: abortController.signal,
                onEvent: (event) => {
                    if (event.type === "thread") {
                        setThreadId(event.threadId);
                    } else if (event.type === "tool_start") {
                        // Крок агента лишається в повідомленні: під відповіддю видно, що він робив
                        setStatus(null);
                        updateMessage(assistantId, (message) => ({
                            ...message,
                            steps: [...(message.steps ?? []), { ...event.step, status: "running" }],
                        }));
                    } else if (event.type === "tool_end") {
                        updateMessage(assistantId, (message) => ({
                            ...message,
                            steps: (message.steps ?? []).map((step) =>
                                step.id === event.id ? { ...step, status: event.status } : step),
                        }));
                    } else if (event.type === "status") {
                        setStatus(event.text);
                    } else if (event.type === "text") {
                        setStatus(null);
                        updateMessage(assistantId, (message) => ({ ...message, content: message.content + event.delta }));
                    } else if (event.type === "trains") {
                        // кілька пошуків за одну відповідь (напр. дві дати) — картки додаються, а не замінюються
                        updateMessage(assistantId, (message) => {
                            const shown = new Set((message.trains ?? []).map((train) => train.id));
                            const added = event.trains.filter((train) => !shown.has(train.id));
                            return { ...message, trains: [...(message.trains ?? []), ...added] };
                        });
                    } else if (event.type === "schedule") {
                        // розклад того самого рейсу вдруге — замінюємо, інші рейси додаються
                        updateMessage(assistantId, (message) => ({
                            ...message,
                            schedules: [
                                ...(message.schedules ?? []).filter((schedule) => schedule.id !== event.schedule.id),
                                event.schedule,
                            ],
                        }));
                    } else if (event.type === "carriages") {
                        // склад того самого рейсу вдруге — замінюємо, інші рейси додаються
                        updateMessage(assistantId, (message) => ({
                            ...message,
                            compositions: [
                                ...(message.compositions ?? []).filter((item) => item.id !== event.composition.id),
                                event.composition,
                            ],
                        }));
                    } else if (event.type === "navigate") {
                        // Агент відкриває сторінку одразу; у чаті лишається картка, щоб повернутися
                        openSitePage(navigate, event.navigation);
                        if (window.matchMedia("(max-width: 600px)").matches) setIsOpen(false);
                        updateMessage(assistantId, (message) => ({
                            ...message,
                            navigations: [...(message.navigations ?? []), event.navigation],
                        }));
                    } else if (event.type === "reservation") {
                        addReservedTicket(event.reservation.ticket);
                        updateMessage(assistantId, (message) => ({
                            ...message,
                            reservations: [...(message.reservations ?? []), event.reservation],
                        }));
                    }
                },
            });
            updateMessage(assistantId, (message) => ({ ...message, pending: false }));
        } catch (error) {
            const wasStopped = error?.name === "AbortError";
            updateMessage(assistantId, (message) => ({
                ...message,
                // крок, що не встиг завершитись, не має крутитися вічно
                steps: message.steps?.map((step) =>
                    step.status === "running" ? { ...step, status: wasStopped ? "stopped" : "error" } : step),
                pending: false,
                error: !wasStopped,
                stopped: wasStopped,
                content: wasStopped
                    ? message.content
                    : "Не вдалося отримати відповідь. Спробуйте ще раз трохи пізніше.",
            }));
        } finally {
            setStatus(null);
            setIsResponding(false);
            abortControllerRef.current = null;
        }
    }, [isResponding, messages, pathname, search, navigate, threadId]);

    const stopResponding = useCallback(() => abortControllerRef.current?.abort(), []);

    // «Очистити розмову» = почати нову: наступне повідомлення піде без thread_id
    const clearHistory = useCallback(() => {
        abortControllerRef.current?.abort();
        setMessages([]);
        setThreadId(null);
    }, []);

    // Відкрити чат і (за потреби) одразу надіслати запитання — для кнопок-підказок
    const openChat = useCallback((initialQuestion) => {
        setIsOpen(true);
        if (initialQuestion) {
            sendMessage(initialQuestion);
        }
    }, [sendMessage]);

    const value = useMemo(() => ({
        isOpen,
        messages,
        isResponding,
        status,
        openChat,
        closeChat: () => setIsOpen(false),
        toggleChat: () => setIsOpen((open) => !open),
        sendMessage,
        stopResponding,
        clearHistory,
    }), [isOpen, messages, isResponding, status, openChat, sendMessage, stopResponding, clearHistory]);

    return <AiChatContext.Provider value={value}>{children}</AiChatContext.Provider>;
}
