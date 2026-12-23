// Міст між чатом і кошиком сайту. Кошик живе в localStorage, агент його не бачить:
// - перед запитом агент отримує місця з кошика (щоб не перевищити ліміт і не взяти те саме місце);
// - після тимчасової броні агентом квиток дописується в кошик, а сторінки й навбар оновлюються.
import {
    CART_CHANGED_EXTERNALLY_EVENT,
    maxTicketsInCart,
    ticketBookingProcessingService,
} from "../../../SystemUtils/UserTicketCart/TicketManagementService/TicketBookingProcessingService.js";

const readTickets = () => {
    try {
        return JSON.parse(localStorage.getItem("potentialTicketsCart"))?.potentialTicketsList ?? [];
    } catch {
        return [];
    }
};

const seatKey = (ticket) => ticketBookingProcessingService.GENERATE_SEAT_KEY(
    ticket.train_race_id,
    ticket.carriage_position_in_squad,
    ticket.place_in_carriage,
    ticket.trip_starting_station,
    ticket.trip_ending_station,
);

// Прострочені й невдалі квитки лежать у кошику лише як повідомлення, місця вони не займають
const isAlive = (ticket) =>
    ticket.ticket_status === "SELECTED_YET_NOT_RESERVED"
    || (ticket.ticket_status === "RESERVED" && new Date(ticket.booking_expiration_time) > new Date());

// Для купівлі агенту потрібні й дані броні, тож заброньований квиток іде повністю, але
// БЕЗ імен пасажирів: їх агент отримує лише з картки підтвердження
const withoutPassenger = (ticket) => {
    const copy = { ...ticket };
    delete copy.passenger_trip_info;
    return copy;
};

export const getCartSeats = () => readTickets().filter(isAlive).map((ticket) => ({
    train_race_id: ticket.train_race_id,
    carriage: ticket.carriage_position_in_squad,
    place: ticket.place_in_carriage,
    ticket: ticket.ticket_status === "RESERVED" ? withoutPassenger(ticket) : null,
}));

export const isReservedInCart = (ticket) => {
    const key = seatKey(ticket);
    return readTickets().some((item) => item.ticket_status === "RESERVED" && seatKey(item) === key);
};

// Коли агент востаннє змінив кошик: картка складу, що з'явилася в тій самій відповіді
// після броні, пропустила подію (ще не слухала) — за цим часом вона зрозуміє, що застаріла
let lastExternalChangeAt = 0;
export const getLastExternalCartChange = () => lastExternalChangeAt;

// Квиток з картки купівлі -> той самий ключ місця, що й у квитка з кошика
const purchaseSeatKey = (item) => ticketBookingProcessingService.GENERATE_SEAT_KEY(
    item.trainRaceId, item.carriage, item.place, item.tripFromId, item.tripToId);

export const areReservedInCart = (items) => {
    const reserved = new Set(readTickets().filter((t) => t.ticket_status === "RESERVED").map(seatKey));
    return items.every((item) => reserved.has(purchaseSeatKey(item)));
};

export const readPassenger = (item) => {
    const key = purchaseSeatKey(item);
    const info = readTickets().find((ticket) => seatKey(ticket) === key)?.passenger_trip_info;
    return { name: info?.passenger_name ?? "", surname: info?.passenger_surname ?? "" };
};

// Ім'я з картки — у кошик, щоб його побачила й сторінка оформлення. Місця не змінились,
// тому картки складу не оновлюємо (namesOnly)
export const savePassenger = (item, { name, surname }) => {
    const key = purchaseSeatKey(item);
    localStorage.setItem("potentialTicketsCart", JSON.stringify({
        potentialTicketsList: readTickets().map((ticket) => (seatKey(ticket) === key
            ? { ...ticket, passenger_trip_info: { passenger_name: name, passenger_surname: surname } }
            : ticket)),
    }));
    window.dispatchEvent(new CustomEvent(CART_CHANGED_EXTERNALLY_EVENT, { detail: { namesOnly: true } }));
};

// Куплене прибираємо з кошика, а решта квитків лишається (сторінка оплати очищує весь кошик)
export const removePurchasedTickets = (items) => {
    const bought = new Set(items.map(purchaseSeatKey));
    ticketBookingProcessingService.SAVE_POTENTIAL_TICKET_CART_TO_STORAGE({
        potentialTicketsList: readTickets().filter((ticket) => !bought.has(seatKey(ticket))),
    });
    notifyPages();
};

const notifyPages = () => {
    lastExternalChangeAt = Date.now();
    window.dispatchEvent(new Event(CART_CHANGED_EXTERNALLY_EVENT));
};

// Викликати лише на живу подію від агента, а не під час показу історії чату:
// інакше після перезавантаження сторінки в кошик повернулася б прострочена бронь
export const addReservedTicket = (ticket) => {
    const key = seatKey(ticket);
    let tickets = readTickets().filter((item) => seatKey(item) !== key);
    if (tickets.length >= maxTicketsInCart) {
        tickets = tickets.filter(isAlive);
    }
    ticketBookingProcessingService.SAVE_POTENTIAL_TICKET_CART_TO_STORAGE({
        potentialTicketsList: [...tickets, ticket],
    });
    notifyPages();
};

// Те саме, що кнопка «Оформити» в кошику: решта обраних місць теж резервується на сервері
export const reserveRemainingTickets = async () => {
    await ticketBookingProcessingService.INITIALIZE_TICKET_BOOKING_PROCESS(() => {});
    notifyPages();
};
