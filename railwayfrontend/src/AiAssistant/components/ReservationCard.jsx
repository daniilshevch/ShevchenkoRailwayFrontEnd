// Картка тимчасової броні (artifact інструмента reserve_seat): місце, ціна, таймер і «Оформити».
// Стан бере з кошика сайту: якщо квиток звідти прибрали чи купили, кнопка зникає.
import { useEffect, useState } from 'react';
import { ArrowRightOutlined, CheckCircleFilled, ClockCircleOutlined } from '@ant-design/icons';
import { TicketTimer } from '../../../SystemUtils/UserTicketCart/TicketTimer/TicketTimer.jsx';
import { changeCarriageTypeIntoUkrainian } from '../../../SystemUtils/InterpreterMethodsAndDictionaries/CarriagesDictionaries.js';
import { isReservedInCart } from '../services/cartBridge.js';
import './ReservationCard.css';

const formatDeparture = (iso) => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return `${date.toLocaleDateString("uk-UA", { day: "numeric", month: "long" })}, ${iso.slice(11, 16)}`;
};

function ReservationCard({ reservation, onCheckout }) {
    const { ticket } = reservation;
    const [isInCart, setIsInCart] = useState(() => isReservedInCart(ticket));
    const [isExpired, setIsExpired] = useState(() => new Date(ticket.booking_expiration_time) <= new Date());
    const [isCheckingOut, setIsCheckingOut] = useState(false);

    useEffect(() => {
        const refresh = () => setIsInCart(isReservedInCart(ticket));
        refresh();
        window.addEventListener('cartUpdated', refresh);
        window.addEventListener('storage', refresh);
        return () => {
            window.removeEventListener('cartUpdated', refresh);
            window.removeEventListener('storage', refresh);
        };
    }, [ticket]);

    const handleCheckout = async () => {
        setIsCheckingOut(true);
        try {
            await onCheckout();
        } finally {
            setIsCheckingOut(false);
        }
    };

    const isActive = isInCart && !isExpired;
    let statusText = "Місце заброньовано";
    if (isExpired) statusText = "Час броні минув";
    else if (!isInCart) statusText = "Уже не в кошику";

    return (
        <div className={`ai-reservation-card${isActive ? "" : " is-inactive"}`}>
            <div className="ai-reservation-status">
                {isActive ? <CheckCircleFilled aria-hidden="true" /> : <ClockCircleOutlined aria-hidden="true" />}
                <span>{statusText}</span>
                {isActive && (
                    <TicketTimer
                        expirationTime={ticket.booking_expiration_time}
                        onExpire={() => setIsExpired(true)}
                    />
                )}
            </div>
            <div className="ai-reservation-seat">
                Вагон <strong>{ticket.carriage_position_in_squad}</strong>, місце <strong>{ticket.place_in_carriage}</strong>
            </div>
            <div className="ai-reservation-meta">
                {[
                    changeCarriageTypeIntoUkrainian(ticket.carriage_type),
                    ticket.carriage_quality_class && `клас ${ticket.carriage_quality_class}`,
                    reservation.berth,
                ].filter(Boolean).join(" · ")}
            </div>
            <div className="ai-reservation-meta">
                {reservation.trainNumber} · {reservation.tripFrom} → {reservation.tripTo} · {formatDeparture(ticket.trip_starting_station_departure_time)}
            </div>
            <div className="ai-reservation-footer">
                <strong>{Math.round(ticket.price)} ₴</strong>
                {isActive && (
                    <button type="button" className="ai-train-select" onClick={handleCheckout} disabled={isCheckingOut}>
                        Оформити <ArrowRightOutlined />
                    </button>
                )}
            </div>
        </div>
    );
}

export default ReservationCard;
