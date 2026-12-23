// Як подія агента змінює повідомлення в чаті: картки поїздів, розкладу, складу, броні, купівлі, переходу.
// Чиста функція без побічних дій (кошик, перехід) — тому однакова і для живого потоку,
// і для відкриття збереженого чату: старий чат виглядає так само, як під час розмови.
export function applyCardEvent(message, event) {
    switch (event.type) {
        case "trains": {
            // кілька пошуків за одну відповідь (напр. дві дати) — картки додаються, а не замінюються
            const shown = new Set((message.trains ?? []).map((train) => train.id));
            const added = event.trains.filter((train) => !shown.has(train.id));
            return { ...message, trains: [...(message.trains ?? []), ...added] };
        }
        case "schedule":
            // розклад того самого рейсу вдруге — замінюємо, інші рейси додаються
            return {
                ...message,
                schedules: [
                    ...(message.schedules ?? []).filter((schedule) => schedule.id !== event.schedule.id),
                    event.schedule,
                ],
            };
        case "carriages":
            return {
                ...message,
                compositions: [
                    ...(message.compositions ?? []).filter((item) => item.id !== event.composition.id),
                    event.composition,
                ],
            };
        case "reservation":
            return { ...message, reservations: [...(message.reservations ?? []), event.reservation] };
        case "purchase": {
            // підсумок (куплено / скасовано) приходить з тим самим id і оновлює ту саму картку
            const others = (message.purchases ?? []).filter((item) => item.id !== event.purchase.id);
            return { ...message, purchases: [...others, event.purchase] };
        }
        case "tool_steps":
            // не картка, а кроки всередині виклику інструмента — під його чипом
            return {
                ...message,
                steps: message.steps?.map((step) =>
                    step.id === event.id ? { ...step, substeps: event.substeps } : step),
            };
        case "navigate":
            return { ...message, navigations: [...(message.navigations ?? []), event.navigation] };
        default:
            return message;
    }
}
