// ПРОТОТИП. Імітація сервісу AI-агента, поки справжній (LangGraph) ще не готовий.
//
// Контракт, який має зберегти справжня реалізація:
//   streamAgentReply({ messages, pageContext, signal, onEvent }) -> Promise<void>
// де onEvent отримує події по черзі:
//   { type: "status", text }        — агент виконує інструмент («Шукаю поїзди…»)
//   { type: "text", delta }         — наступний шматок тексту відповіді (streaming)
//   { type: "trains", trains }      — структуровані результати пошуку для карток
// Справжня версія читатиме ці події з SSE / потокового fetch до `/agent/...`.

const wait = (ms, signal) => new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
    }, { once: true });
});

const streamText = async (text, onEvent, signal) => {
    const words = text.split(/(\s+)/);
    for (const word of words) {
        await wait(18 + Math.random() * 30, signal);
        onEvent({ type: "text", delta: word });
    }
};

const tomorrow = () => {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    return date.toISOString().slice(0, 10);
};

const buildMockTrains = (departureDate) => [
    {
        id: "mock-1", trainNumber: "105Л", trainName: "Галичина",
        from: { english: "Lviv", ukrainian: "Львів" }, to: { english: "Odesa-Holovna", ukrainian: "Одеса-Головна" },
        departure: "21:40", arrival: "08:15", duration: "10 год 35 хв", date: departureDate,
        freePlaces: 37, priceFrom: 640,
    },
    {
        id: "mock-2", trainNumber: "92К", trainName: "Чорноморець",
        from: { english: "Lviv", ukrainian: "Львів" }, to: { english: "Odesa-Holovna", ukrainian: "Одеса-Головна" },
        departure: "17:05", arrival: "04:50", duration: "11 год 45 хв", date: departureDate,
        freePlaces: 4, priceFrom: 980,
    },
];

const pageHint = (pageContext) => {
    if (pageContext?.page === "carriages") {
        return "\n\nБачу, ви зараз на схемі вагонів. Можу підказати, які місця нижні, де розташовані туалети або як вибрати місця поруч для кількох пасажирів.";
    }
    if (pageContext?.page === "booking") {
        return "\n\nВи на сторінці оформлення: якщо щось незрозуміло з даними пасажира чи додатковими послугами — питайте.";
    }
    return "";
};

export async function streamAgentReply({ messages, pageContext, signal, onEvent }) {
    const lastMessage = messages[messages.length - 1]?.content.toLowerCase() ?? "";

    await wait(400, signal);

    if (/(знайди|поїзд|потяг|квит).*(льв|одес)|→|->/.test(lastMessage)) {
        onEvent({ type: "status", text: "Шукаю поїзди…" });
        await wait(1200, signal);
        onEvent({ type: "status", text: "Перевіряю вільні місця…" });
        await wait(800, signal);
        await streamText("Знайшов **2 поїзди** Львів → Одеса-Головна на завтра. У «Чорноморця» залишилось лише 4 місця, тож якщо він вам підходить — краще не зволікати.", onEvent, signal);
        onEvent({ type: "trains", trains: buildMockTrains(tomorrow()) });
        return;
    }

    if (/поверн/.test(lastMessage)) {
        onEvent({ type: "status", text: "Шукаю правила повернення…" });
        await wait(900, signal);
        await streamText("Повернути квиток можна в особистому кабінеті: **Мої квитки → обрати квиток → Повернути**. Кошти повертаються на картку, з якої була оплата.\n\nЯкщо рейс скасовано, скористайтесь сервісом «Претензійне повернення».", onEvent, signal);
        return;
    }

    if (/інвалід|інклюзив|безбар/.test(lastMessage)) {
        onEvent({ type: "status", text: "Шукаю інформацію про доступність…" });
        await wait(900, signal);
        await streamText("У частині поїздів є **інклюзивні вагони** з ширшими проходами та адаптованим туалетом. Також можна замовити **вокзального помічника**, який допоможе з посадкою й багажем.", onEvent, signal);
        return;
    }

    await streamText(`Це прототип чату: справжній AI-агент ще в розробці, тому зараз я відповідаю заготовками.\n\nСпробуйте запитати «Знайди поїзд Львів → Одеса на завтра» — покажу, як виглядатимуть картки рейсів.${pageHint(pageContext)}`, onEvent, signal);
}
