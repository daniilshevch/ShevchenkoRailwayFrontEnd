// Як подія агента змінює повідомлення в чаті: картки поїздів, розкладу, складу, броні, купівлі, переходу.
// Чиста функція без побічних дій (кошик, перехід) — тому однакова і для живого потоку,
// і для відкриття збереженого чату: старий чат виглядає так само, як під час розмови.
// Кожна картка пам'ятає callId — виклик інструмента, під чипом якого її показувати.
export function applyCardEvent(message, event) {
    const { callId } = event;
    const withCall = (item) => ({ ...item, callId });
    switch (event.type) {
        case "trains": {
            // кілька пошуків за одну відповідь — у кожного свої картки. Той самий пошук удруге
            // (модель інколи повторює) дублювати не варто
            const shown = message.trains ?? [];
            const idsOf = (trains) => trains.map((train) => train.id).join();
            const isRepeated = [...new Set(shown.map((train) => train.callId))].some((id) =>
                idsOf(shown.filter((train) => train.callId === id)) === idsOf(event.trains));
            return isRepeated ? message : { ...message, trains: [...shown, ...event.trains.map(withCall)] };
        }
        case "schedule":
            // розклад того самого рейсу вдруге — замінюємо, інші рейси додаються
            return {
                ...message,
                schedules: [
                    ...(message.schedules ?? []).filter((schedule) => schedule.id !== event.schedule.id),
                    withCall(event.schedule),
                ],
            };
        case "carriages":
            return {
                ...message,
                compositions: [
                    ...(message.compositions ?? []).filter((item) => item.id !== event.composition.id),
                    withCall(event.composition),
                ],
            };
        case "reservation":
            return { ...message, reservations: [...(message.reservations ?? []), withCall(event.reservation)] };
        case "purchase": {
            // підсумок (куплено / скасовано) приходить з тим самим id і оновлює ту саму картку
            const others = (message.purchases ?? []).filter((item) => item.id !== event.purchase.id);
            return { ...message, purchases: [...others, withCall(event.purchase)] };
        }
        case "tool_steps":
            // не картка, а кроки всередині виклику інструмента — під його чипом
            return {
                ...message,
                steps: message.steps?.map((step) =>
                    step.id === event.id ? { ...step, substeps: event.substeps } : step),
            };
        case "navigate":
            return { ...message, navigations: [...(message.navigations ?? []), withCall(event.navigation)] };
        default:
            return message;
    }
}

// Чи показувати картки під чипами своїх інструментів (інакше — після тексту, див. AiChatWidget)
export const isChronologicalMessage = (message) =>
    (message.steps?.length ?? 0) > 1 || (message.purchases?.length ?? 0) > 0;
