// Клієнт справжнього AI-агента (FastAPI + LangGraph): POST {AGENT_URL}/chat/stream, відповідь — SSE.
//
// Контракт той самий, що й у mockAgentService.js (заглушка threadId просто ігнорує):
//   streamAgentReply({ messages, threadId, signal, onEvent }) -> Promise<void>
//   onEvent: { type: "thread", threadId } | { type: "text", delta } | { type: "trains", trains }
//          | { type: "schedule", schedule } | { type: "carriages", composition }
//          | { type: "reservation", reservation }  — місце заброньовано, квиток треба додати в кошик
//          | { type: "tool_step", id, substep }  — крок усередині інструмента: { key, title, detail, status }
//          | { type: "tool_steps", id, substeps }  — усі такі кроки разом (підсумок виклику)
//          | { type: "purchase", purchase }  — картка купівлі або її підсумок (status)
//          | { type: "navigate", navigation: { id, url, label, requiresLogin } } — відкрити сторінку
//          | { type: "tool_start", step: { id, tool, group, args } }
//          | { type: "tool_end", id, status: "done" | "error" }
//   (заглушка замість tool_start/tool_end надсилає { type: "status", text })
//
// EventSource тут не підходить: він уміє лише GET, а нам треба надіслати повідомлення в тілі.
// Тому потік читається вручну через fetch + ReadableStream.
//
// Рішення з картки купівлі: streamPurchaseDecision — той самий потік подій з місця зупинки.
//
// Збережені чати (лише для тих, хто увійшов): fetchChats, fetchChatMessages, renameChat, deleteChat.

import { AGENT_URL } from "../aiAssistantConfig.js";
import { getCartSeats } from "./cartBridge.js";
import { applyCardEvent } from "./chatMessages.js";
import { userAuthenticationService } from "../../../SystemUtils/UserAuthenticationService/UserAuthenticationService.js";
import changeTrainRouteIdIntoUkrainian, { getTrainRouteIdFromTrainRaceId } from "../../../SystemUtils/InterpreterMethodsAndDictionaries/TrainRoutesDictionary.js";
import changeTrainRouteBrandedNameIntoUkrainian from "../../../SystemUtils/InterpreterMethodsAndDictionaries/TrainBrandedNamesDictionary.js";

// Розклад рейсу з агента (snake_case, див. ScheduleCard в adapters/schedule.py) -> формат віджета
const toWidgetSchedule = (card) => ({
    id: card.train_race_id,
    trainNumber: changeTrainRouteIdIntoUkrainian(card.train_number),
    trainClass: card.train_class,
    route: card.route,
    tripFrom: card.trip_from,
    tripTo: card.trip_to,
    tripDate: card.trip_date,
    tripDuration: card.trip_duration,
    intermediateStops: card.intermediate_stops,
    stops: card.stops.map((stop) => ({
        station: stop.station,
        arrivalTime: stop.arrival_time,
        departureTime: stop.departure_time,
        dayOffset: stop.day_offset,
        stopMinutes: stop.stop_minutes,
        km: stop.km,
        inTrip: stop.in_trip,
        tripRole: stop.trip_role,
    })),
});

// Склад поїзда з агента (snake_case, див. CarriagesCard в adapters/carriages.py) -> формат віджета
const toWidgetComposition = (card) => ({
    id: card.train_race_id,
    receivedAt: Date.now(), // див. getLastExternalCartChange у cartBridge.js
    trainRaceId: card.train_race_id,
    trainNumber: changeTrainRouteIdIntoUkrainian(card.train_number),
    trainClass: card.train_class,
    tripFrom: card.trip_from,
    tripTo: card.trip_to,
    // англійські назви станцій — для посилання на сторінку вагонів сайту
    tripFromId: card.trip_from_id,
    tripToId: card.trip_to_id,
    departure: card.departure,
    arrival: card.arrival,
    duration: card.duration,
    carriages: card.carriages.map((carriage) => ({
        number: carriage.number,
        carriageType: carriage.carriage_type,
        carriageClass: carriage.carriage_class,
        price: carriage.price,
        free: carriage.free,
        total: carriage.total,
        amenities: carriage.amenities,
        occupied: carriage.occupied,
    })),
});

// Бронь з агента (див. ReservationCard в adapters/reservation.py); ticket — уже у форматі кошика сайту
const toWidgetReservation = (card) => ({
    id: card.id,
    trainNumber: changeTrainRouteIdIntoUkrainian(getTrainRouteIdFromTrainRaceId(card.ticket.train_race_id)),
    tripFrom: card.trip_from,
    tripTo: card.trip_to,
    berth: card.berth,
    ticket: card.ticket,
});

// Купівля з агента (див. PurchaseProposal в agent/purchase.py). status: pending — чекає на рішення,
// processing / cancelling — надіслано, purchased / cancelled / failed / unknown — підсумок
const toWidgetPurchase = (card, status) => ({
    id: card.id,
    status,
    total: card.total,
    tickets: card.tickets.map((ticket) => ({
        ticketId: ticket.ticket_id,
        trainRaceId: ticket.train_race_id,
        trainNumber: ticket.train_number,
        trainClass: ticket.train_class,
        tripFromId: ticket.trip_from_id,
        tripToId: ticket.trip_to_id,
        tripFrom: ticket.trip_from,
        tripTo: ticket.trip_to,
        departure: ticket.departure,
        arrival: ticket.arrival,
        carriage: ticket.carriage,
        carriageType: ticket.carriage_type,
        carriageClass: ticket.carriage_class,
        place: ticket.place,
        berth: ticket.berth,
        price: ticket.price,
        expiresAt: ticket.expires_at,
    })),
});

// Картка поїзда з агента (snake_case, див. TrainCard в adapters/search.py) -> формат віджета
const toWidgetTrain = (card) => ({
    id: card.train_race_id,
    // ті самі словники, що й на сторінці пошуку: "8SH" -> "8Ш", "Molfar" -> "Мольфар"
    trainNumber: changeTrainRouteIdIntoUkrainian(card.train_number),
    trainName: changeTrainRouteBrandedNameIntoUkrainian(card.name) ?? card.name ?? "",
    trainClass: card.train_class,
    route: card.route,
    from: card.from_station,
    to: card.to_station,
    date: card.search_date,
    departure: card.departure_time,
    arrival: card.arrival_time,
    arrivalNextDay: card.arrival_next_day,
    duration: card.duration,
    onSale: card.on_sale,
    freePlaces: card.free_places,
    priceFrom: card.price_from,
    seatTypes: card.seat_types.map((seat) => ({
        type: seat.carriage_type,
        free: seat.free,
        total: seat.total,
        priceFrom: seat.price_from,
        classes: seat.classes.map((seatClass) => ({
            name: seatClass.carriage_class,
            free: seatClass.free,
            priceFrom: seatClass.price_from,
        })),
    })),
});

const authHeaders = () => {
    // JWT користувача, якщо він увійшов: агент перешле його в .NET API як є
    const token = userAuthenticationService.getCurrentUser()?.token;
    return token ? { Authorization: `Bearer ${token}` } : {};
};

// Свіжий склад поїзда для картки в чаті: GET {AGENT_URL}/trains/{id}/carriages — без LLM,
// у тому ж форматі, що й подія train_carriages. Пам'ять моделі це не змінює.
export async function fetchComposition({ trainRaceId, tripFromId, tripToId }, signal) {
    const query = new URLSearchParams({ from: tripFromId, to: tripToId });
    const response = await fetch(
        `${AGENT_URL}/trains/${encodeURIComponent(trainRaceId)}/carriages?${query}`,
        { headers: authHeaders(), signal },
    );
    if (!response.ok) {
        throw new Error(await readErrorMessage(response));
    }
    return toWidgetComposition(await response.json());
}

// Подія агента з карткою (SSE або збережений чат) -> подія віджета; null — не картка.
// callId — виклик інструмента, який дав картку: під його чипом вона й малюється. Кілька карток
// одного виклику мають id виду "<tool_call_id>:<номер>"
const toWidgetEvent = (event, data) => {
    const card = toCardEvent(event, data);
    return card && { ...card, callId: data.id?.replace(/:\d+$/, "") };
};

const toCardEvent = (event, data) => {
    switch (event) {
        case "train_cards":
            return { type: "trains", trains: data.trains.map(toWidgetTrain) };
        case "train_schedule":
            return { type: "schedule", schedule: toWidgetSchedule(data) };
        case "train_carriages":
            return { type: "carriages", composition: toWidgetComposition(data) };
        case "ticket_reserved":
            return { type: "reservation", reservation: toWidgetReservation(data) };
        case "tool_steps":
            return { type: "tool_steps", id: data.id, substeps: data.steps };
        case "purchase_confirmation":
            return { type: "purchase", purchase: toWidgetPurchase(data, "pending") };
        case "purchase_result":
            return { type: "purchase", purchase: toWidgetPurchase(data, data.status) };
        case "navigate":
            return {
                type: "navigate",
                navigation: { id: data.id, url: data.url, label: data.label, requiresLogin: data.requires_login },
            };
        default:
            return null;
    }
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

// Історію розмови агент зберігає сам (за thread_id), тож надсилаємо лише нове повідомлення.
// threadId === null — перше повідомлення: агент створить розмову й поверне її id подією `thread`.
// pageContext.path — сторінка, яку бачить користувач: агент перетворить її на опис для моделі.
export async function streamAgentReply({ messages, threadId, pageContext, signal, onEvent }) {
    await streamEvents("/chat/stream", {
        message: messages[messages.length - 1].content,
        thread_id: threadId ?? null,
        cart: getCartSeats(),
        page: pageContext?.path ?? null,
    }, { signal, onEvent });
}

// Рішення щодо покупки (action: "confirm" | "cancel"): агент іде далі з місця, де зупинився.
// passengers: [{ ticket_id, name, surname }] — агент передає їх у .NET API, але не моделі
export async function streamPurchaseDecision({ threadId, purchaseId, action, passengers, pageContext, onEvent }) {
    await streamEvents("/chat/confirm", {
        thread_id: threadId,
        confirmation_id: purchaseId,
        action,
        passengers,
        cart: getCartSeats(),
        page: pageContext?.path ?? null,
    }, { onEvent });
}

async function streamEvents(path, body, { signal, onEvent }) {
    const response = await fetch(`${AGENT_URL}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify(body),
        signal,
    });
    if (!response.ok) {
        const error = new Error(await readErrorMessage(response));
        error.status = response.status; // відмова ще до початку відповіді
        throw error;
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

            if (event === "thread") {
                onEvent({ type: "thread", threadId: data.thread_id });
            } else if (event === "tool_call") {
                onEvent({ type: "tool_start", step: { id: data.id, tool: data.tool, group: data.group, args: data.args } });
            } else if (event === "tool_step") {
                onEvent({ type: "tool_step", id: data.id, substep: data.step });
            } else if (event === "tool_result") {
                onEvent({ type: "tool_end", id: data.id, status: data.status === "error" ? "error" : "done" });
            } else if (toWidgetEvent(event, data)) {
                onEvent(toWidgetEvent(event, data));
            } else if (event === "text") {
                onEvent({ type: "text", delta: data.delta });
            } else if (event === "error") {
                throw new Error(data.message);
            } else if (event === "done") {
                return;
            }
        }
    }
}


// ---------- Збережені чати ----------

const requestChats = async (path, options = {}) => {
    const response = await fetch(`${AGENT_URL}/chats${path}`, {
        ...options,
        headers: { ...(options.body ? { "Content-Type": "application/json" } : {}), ...authHeaders() },
    });
    if (!response.ok) {
        throw new Error(await readErrorMessage(response));
    }
    return response.status === 204 ? null : response.json();
};

// [{ id, title, updatedAt }] — від останнього активного
export async function fetchChats() {
    const chats = await requestChats("");
    return chats.map((chat) => ({ id: chat.id, title: chat.title, updatedAt: chat.updated_at }));
}

// Повідомлення збереженого чату у форматі віджета: тексти, чипи кроків і картки,
// зібрані тим самим applyCardEvent, що й під час живої відповіді
export async function fetchChatMessages(chatId) {
    const history = await requestChats(`/${encodeURIComponent(chatId)}/messages`);
    return history.map((item, index) => {
        const message = { id: `${chatId}:${index}`, role: item.role, content: item.content };
        if (item.role !== "assistant") return message;
        const steps = item.steps.map((step) => ({
            id: step.id,
            tool: step.tool,
            group: step.group,
            args: step.args,
            status: step.status === "success" ? "done" : step.status,
        }));
        return item.events
            .map(({ event, data }) => toWidgetEvent(event, data))
            .filter(Boolean)
            .reduce(applyCardEvent, { ...message, steps });
    });
}

export const renameChat = (chatId, title) =>
    requestChats(`/${encodeURIComponent(chatId)}`, { method: "PATCH", body: JSON.stringify({ title }) });

export const deleteChat = (chatId) => requestChats(`/${encodeURIComponent(chatId)}`, { method: "DELETE" });
