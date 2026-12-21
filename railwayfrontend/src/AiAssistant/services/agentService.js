// Клієнт справжнього AI-агента (FastAPI + LangGraph): POST {AGENT_URL}/chat/stream, відповідь — SSE.
//
// Контракт той самий, що й у mockAgentService.js (заглушка threadId просто ігнорує):
//   streamAgentReply({ messages, threadId, signal, onEvent }) -> Promise<void>
//   onEvent: { type: "thread", threadId } | { type: "text", delta } | { type: "trains", trains }
//          | { type: "schedule", schedule } | { type: "carriages", composition }
//          | { type: "reservation", reservation }  — місце заброньовано, квиток треба додати в кошик
//          | { type: "navigate", navigation: { id, url, label, requiresLogin } } — відкрити сторінку
//          | { type: "tool_start", step: { id, tool, group, args } }
//          | { type: "tool_end", id, status: "done" | "error" }
//   (заглушка замість tool_start/tool_end надсилає { type: "status", text })
//
// EventSource тут не підходить: він уміє лише GET, а нам треба надіслати повідомлення в тілі.
// Тому потік читається вручну через fetch + ReadableStream.

import { AGENT_URL } from "../aiAssistantConfig.js";
import { getCartSeats } from "./cartBridge.js";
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
    const message = messages[messages.length - 1].content;

    const headers = { "Content-Type": "application/json", ...authHeaders() };

    const response = await fetch(`${AGENT_URL}/chat/stream`, {
        method: "POST",
        headers,
        body: JSON.stringify({
            message,
            thread_id: threadId ?? null,
            cart: getCartSeats(),
            page: pageContext?.path ?? null,
        }),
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

            if (event === "thread") {
                onEvent({ type: "thread", threadId: data.thread_id });
            } else if (event === "tool_call") {
                onEvent({ type: "tool_start", step: { id: data.id, tool: data.tool, group: data.group, args: data.args } });
            } else if (event === "tool_result") {
                onEvent({ type: "tool_end", id: data.id, status: data.status === "error" ? "error" : "done" });
            } else if (event === "train_cards") {
                onEvent({ type: "trains", trains: data.trains.map(toWidgetTrain) });
            } else if (event === "train_schedule") {
                onEvent({ type: "schedule", schedule: toWidgetSchedule(data) });
            } else if (event === "train_carriages") {
                onEvent({ type: "carriages", composition: toWidgetComposition(data) });
            } else if (event === "navigate") {
                onEvent({
                    type: "navigate",
                    navigation: { id: data.id, url: data.url, label: data.label, requiresLogin: data.requires_login },
                });
            } else if (event === "ticket_reserved") {
                onEvent({ type: "reservation", reservation: toWidgetReservation(data) });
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
