// Картка купівлі (інструмент purchase_tickets): агент зупинився і чекає на рішення людини.
// Квитки, імена пасажирів -> «Підтвердити» -> вікно остаточного підтвердження -> етапи -> підсумок.
//
// Імена беруться з кошика й одразу туди ж записуються: сторінка оформлення і картка бачать
// те саме. Моделі вони не показуються: ідуть у POST /chat/confirm, а звідти прямо в .NET API.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Modal } from 'antd';
import {
    ArrowRightOutlined,
    CheckCircleFilled,
    CheckOutlined,
    ClockCircleOutlined,
    CloseCircleFilled,
    CreditCardOutlined,
    ExclamationCircleFilled,
    LoadingOutlined,
    MailOutlined,
    SearchOutlined,
    SignatureOutlined,
} from '@ant-design/icons';
import { TicketTimer } from '../../../SystemUtils/UserTicketCart/TicketTimer/TicketTimer.jsx';
import { formatDM_HM } from '../../../SystemUtils/InterpreterMethodsAndDictionaries/TimeFormaters.js';
import { areReservedInCart, readPassenger, savePassenger } from '../services/cartBridge.js';
import './ReservationCard.css';
import './PurchaseCard.css';

// Ті самі етапи, що на сторінці оплати (TicketBookingCompletionResultPage)
const STAGES = [
    { label: "Місця", icon: <SearchOutlined /> },
    { label: "Квитки", icon: <SignatureOutlined /> },
    { label: "Банк", icon: <CreditCardOutlined /> },
    { label: "Пошта", icon: <MailOutlined /> },
    { label: "Готово", icon: <CheckOutlined /> },
];
const STAGE_MS = 650;
// Далі цього етапу анімація не йде, поки сервер справді не підтвердить покупку
const LAST_STAGE_BEFORE_ANSWER = 1;

const ticketsWord = (count) => (count === 1 ? "квиток" : count < 5 ? "квитки" : "квитків");
const formatPrice = (price) => `${price.toLocaleString("uk-UA")} грн`;

const classModifier = (qualityClass) =>
    ["S", "A", "B", "C"].includes(qualityClass) ? qualityClass.toLowerCase() : "default";

const ACTIVE_TITLES = { pending: "Підтвердження покупки", cancelling: "Скасовуємо покупку" };

const RESULTS = {
    purchased: { tone: "success", icon: <CheckCircleFilled />, title: "Квитки оформлено" },
    cancelled: { tone: "muted", icon: <CloseCircleFilled />, title: "Покупку скасовано" },
    failed: { tone: "danger", icon: <CloseCircleFilled />, title: "Не куплено" },
    unknown: { tone: "warning", icon: <ExclamationCircleFilled />, title: "Результат невідомий" },
    stale: { tone: "muted", icon: <ClockCircleOutlined />, title: "Картка вже неактуальна" },
};

// Номер поточного етапу (0–4); STAGES.length — усі пройдено. Анімується лише жива покупка:
// у збереженому чаті картка одразу показує підсумок
const useStages = (status) => {
    const [stage, setStage] = useState(status === "purchased" ? STAGES.length : 0);
    useEffect(() => {
        const limit = status === "purchased" ? STAGES.length : LAST_STAGE_BEFORE_ANSWER;
        if (!["processing", "purchased"].includes(status) || stage >= limit) return undefined;
        const timer = setTimeout(() => setStage((current) => current + 1), STAGE_MS);
        return () => clearTimeout(timer);
    }, [status, stage]);
    return stage;
};

const readNames = (tickets) =>
    Object.fromEntries(tickets.map((ticket) => [ticket.ticketId, readPassenger(ticket)]));

function PurchaseCard({ purchase, isBusy, onDecide, onOpenTickets }) {
    const { tickets, total, status, errorText } = purchase;
    const [names, setNames] = useState(() => readNames(tickets));
    const [isInCart, setIsInCart] = useState(() => areReservedInCart(tickets));
    const [isExpired, setIsExpired] = useState(() => tickets.some((t) => new Date(t.expiresAt) <= new Date()));
    const [showErrors, setShowErrors] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const cardRef = useRef(null);
    const stage = useStages(status);

    const isPending = status === "pending";
    // Купують усі квитки разом, тож і час рахуємо за тим, чия бронь спливе першою
    const expiresAt = useMemo(
        () => tickets.map((t) => t.expiresAt).sort((a, b) => new Date(a) - new Date(b))[0],
        [tickets],
    );

    // Кошик міг змінитися поза карткою: ім'я ввели на сторінці оформлення або квиток прибрали
    useEffect(() => {
        if (!isPending) return undefined;
        const refresh = () => {
            const inCart = areReservedInCart(tickets);
            setIsInCart(inCart);
            if (inCart) setNames(readNames(tickets));
        };
        refresh();
        window.addEventListener('cartUpdated', refresh);
        window.addEventListener('storage', refresh);
        return () => {
            window.removeEventListener('cartUpdated', refresh);
            window.removeEventListener('storage', refresh);
        };
    }, [tickets, isPending]);

    const canBuy = isPending && isInCart && !isExpired;

    // Бронь спливла чи квиток прибрали, поки було відкрите вікно, — підтверджувати вже нічого
    useEffect(() => {
        if (!canBuy) setIsModalOpen(false);
    }, [canBuy]);

    const changeName = (ticket, field, value) => {
        const passenger = { ...names[ticket.ticketId], [field]: value };
        setNames((current) => ({ ...current, [ticket.ticketId]: passenger }));
        savePassenger(ticket, passenger);
    };

    const isMissing = (ticket, field) => !names[ticket.ticketId]?.[field]?.trim();

    const handleBuy = () => {
        if (tickets.some((ticket) => isMissing(ticket, "name") || isMissing(ticket, "surname"))) {
            setShowErrors(true);
            // клас помилки з'явиться після рендеру, тому шукаємо перше порожнє поле за значенням
            [...cardRef.current.querySelectorAll("input")].find((input) => !input.value.trim())?.focus();
            return;
        }
        setIsModalOpen(true);
    };

    const handleConfirm = () => {
        setIsModalOpen(false);
        onDecide(purchase.id, "confirm", tickets.map((ticket) => ({
            ticket_id: ticket.ticketId,
            name: names[ticket.ticketId].name.trim(),
            surname: names[ticket.ticketId].surname.trim(),
        })));
    };

    const isDone = status === "purchased" && stage >= STAGES.length;
    const showStages = status === "processing" || status === "purchased";
    const result = status === "purchased" && !isDone ? null : RESULTS[status];
    let blockedText = null;
    if (isPending && isExpired) blockedText = "Час броні минув. Попросіть помічника забронювати місце ще раз.";
    else if (isPending && !isInCart) blockedText = "Квитка вже немає в кошику, тому купити його тут не можна.";

    return (
        <div ref={cardRef} className={`ai-purchase-card is-${result?.tone ?? "active"}${canBuy || showStages ? "" : " is-closed"}`}>
            <div className="ai-purchase-head">
                <span className="ai-purchase-title">
                    {result?.icon ?? <CreditCardOutlined aria-hidden="true" />}
                    {result?.title ?? ACTIVE_TITLES[status] ?? "Оформлюємо квитки"}
                </span>
                {canBuy && (
                    <span className="ai-purchase-timer">
                        бронь діє <TicketTimer expirationTime={expiresAt} onExpire={() => setIsExpired(true)} />
                    </span>
                )}
            </div>

            <ul className="ai-purchase-tickets">
                {tickets.map((ticket) => (
                    <li key={ticket.ticketId} className="ai-purchase-ticket">
                        <div className="ai-purchase-ticket-top">
                            <span className="ai-reservation-train">
                                <span className="ai-reservation-train-number">{ticket.trainNumber}</span>
                            </span>
                            <span className="ai-purchase-route">
                                {ticket.tripFrom} <ArrowRightOutlined aria-hidden="true" /> {ticket.tripTo}
                            </span>
                            <span className="ai-purchase-price">{formatPrice(ticket.price)}</span>
                        </div>
                        <div className="ai-purchase-ticket-info">
                            <span className="ai-reservation-chip">{formatDM_HM(ticket.departure)}</span>
                            <span className="ai-reservation-chip">
                                Вагон <b>{ticket.carriage}</b>
                                <span className="ai-reservation-chip-muted">{ticket.carriageType}</span>
                                {ticket.carriageClass && (
                                    <span className={`ai-reservation-chip-class is-${classModifier(ticket.carriageClass)}`}>
                                        {ticket.carriageClass}
                                    </span>
                                )}
                            </span>
                            <span className="ai-reservation-chip">
                                Місце <b>{ticket.place}</b>
                                {ticket.berth && <span className="ai-reservation-chip-muted">{ticket.berth}</span>}
                            </span>
                        </div>
                        {canBuy && (
                            <div className="ai-purchase-names">
                                {[["name", "Ім'я пасажира"], ["surname", "Прізвище пасажира"]].map(([field, label]) => {
                                    const hasError = showErrors && isMissing(ticket, field);
                                    return (
                                        <label key={field} className={`ai-purchase-field${hasError ? " has-error" : ""}`}>
                                            <span>{label}</span>
                                            <input
                                                type="text"
                                                value={names[ticket.ticketId]?.[field] ?? ""}
                                                maxLength={100}
                                                autoComplete="off"
                                                aria-invalid={hasError}
                                                onChange={(event) => changeName(ticket, field, event.target.value)}
                                            />
                                            {hasError && <em>Заповніть поле</em>}
                                        </label>
                                    );
                                })}
                            </div>
                        )}
                    </li>
                ))}
            </ul>

            {showStages && (
                <ol className="ai-purchase-stages" aria-label="Етапи оформлення">
                    {STAGES.map(({ label, icon }, index) => {
                        const state = index < stage || isDone ? "done" : index === stage ? "active" : "idle";
                        return (
                            <li key={label} className={`ai-purchase-stage is-${state}`} aria-current={state === "active" ? "step" : undefined}>
                                <span className="ai-purchase-stage-dot">{icon}</span>
                                <span className="ai-purchase-stage-label">{label}</span>
                            </li>
                        );
                    })}
                </ol>
            )}

            {(blockedText || errorText) && <p className="ai-purchase-note" role="alert">{blockedText ?? errorText}</p>}
            {status === "unknown" && (
                <p className="ai-purchase-note">Квитки могли бути куплені. Перевірте «Мої квитки», перш ніж купувати знову.</p>
            )}

            <div className="ai-purchase-foot">
                <span className="ai-purchase-total">
                    {tickets.length} {ticketsWord(tickets.length)} · <b>{formatPrice(total)}</b>
                </span>
                {canBuy && (
                    <span className="ai-purchase-actions">
                        <button type="button" className="ai-purchase-cancel" disabled={isBusy} onClick={() => onDecide(purchase.id, "cancel", [])}>
                            Скасувати
                        </button>
                        <button type="button" className="ai-train-select" disabled={isBusy} onClick={handleBuy}>
                            Підтвердити <ArrowRightOutlined />
                        </button>
                    </span>
                )}
                {status === "cancelling" && <span className="ai-purchase-wait"><LoadingOutlined /> Скасовуємо…</span>}
                {(isDone || status === "unknown") && (
                    <button type="button" className="ai-train-select" onClick={onOpenTickets}>
                        Мої квитки <ArrowRightOutlined />
                    </button>
                )}
            </div>

            <Modal
                open={isModalOpen}
                onOk={handleConfirm}
                onCancel={() => setIsModalOpen(false)}
                okText="Так, оформити"
                cancelText="Назад"
                centered
                width={420}
                zIndex={1200} // панель чату — 1010, на вузькому екрані 1100
                destroyOnHidden
                className="ai-purchase-modal"
                title={`Оформити ${tickets.length} ${ticketsWord(tickets.length)} на ${formatPrice(total)}?`}
            >
                <ul className="ai-purchase-modal-list">
                    {tickets.map((ticket) => (
                        <li key={ticket.ticketId}>
                            <b>{names[ticket.ticketId]?.name} {names[ticket.ticketId]?.surname}</b>
                            <span>{ticket.trainNumber}, вагон {ticket.carriage}, місце {ticket.place}</span>
                        </li>
                    ))}
                </ul>
                <p className="ai-purchase-modal-warning">
                    <ExclamationCircleFilled aria-hidden="true" />
                    <span>
                        Цю операцію не можна скасувати. Квитки можна буде лише повернути на загальних
                        умовах, із втратою частини суми.
                    </span>
                </p>
            </Modal>
        </div>
    );
}

export default PurchaseCard;
