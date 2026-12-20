// Картка тимчасової броні (artifact інструмента reserve_seat): місце, ціна, таймер і «Оформити».
// Вигляд — як квиток у кошику сайту (UserPotentialTicketCartPanel), лише компактніший.
// Стан бере з кошика сайту: якщо квиток звідти прибрали чи купили, кнопка зникає.
import { useEffect, useState } from 'react';
import { ArrowRightOutlined, CheckCircleFilled, ClockCircleOutlined } from '@ant-design/icons';
import { TicketTimer } from '../../../SystemUtils/UserTicketCart/TicketTimer/TicketTimer.jsx';
import { changeCarriageTypeIntoUkrainian } from '../../../SystemUtils/InterpreterMethodsAndDictionaries/CarriagesDictionaries.js';
import { formatDM_HM } from '../../../SystemUtils/InterpreterMethodsAndDictionaries/TimeFormaters.js';
import { isReservedInCart } from '../services/cartBridge.js';
import './ReservationCard.css';

// Кольори класів — як у кошику й на сторінці пошуку (S фіолетовий, A червоний, B зелений, C синій)
const classModifier = (qualityClass) =>
    ["S", "A", "B", "C"].includes(qualityClass) ? qualityClass.toLowerCase() : "default";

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

    const trainClass = ticket.train_route_quality_class;
    const carriageClass = ticket.carriage_quality_class;

    return (
        <div className={`ai-reservation-card${isActive ? "" : " is-inactive"}`}>
            <div className="ai-reservation-top">
                <span className="ai-reservation-train">
                    <span className="ai-reservation-train-number">{reservation.trainNumber}</span>
                    {trainClass && (
                        <span className={`ai-reservation-train-class is-${classModifier(trainClass)}`}>{trainClass}</span>
                    )}
                </span>
                <span className="ai-reservation-status">
                    {isActive ? <CheckCircleFilled aria-hidden="true" /> : <ClockCircleOutlined aria-hidden="true" />}
                    {statusText}
                    {isActive && (
                        <TicketTimer
                            expirationTime={ticket.booking_expiration_time}
                            onExpire={() => setIsExpired(true)}
                        />
                    )}
                </span>
                <span className="ai-reservation-price">{Math.round(ticket.price)} ₴</span>
            </div>

            <div className="ai-reservation-route">
                <span className="ai-reservation-stop">
                    <span className="ai-reservation-station">{reservation.tripFrom}</span>
                    <span className="ai-reservation-time">{formatDM_HM(ticket.trip_starting_station_departure_time)}</span>
                </span>
                <ArrowRightOutlined className="ai-reservation-arrow" aria-hidden="true" />
                <span className="ai-reservation-stop">
                    <span className="ai-reservation-station">{reservation.tripTo}</span>
                    <span className="ai-reservation-time">{formatDM_HM(ticket.trip_ending_station_arrival_time)}</span>
                </span>
            </div>

            <div className="ai-reservation-bottom">
                <span className="ai-reservation-chips">
                    <span className="ai-reservation-chip">
                        Вагон <b>{ticket.carriage_position_in_squad}</b>
                        <span className="ai-reservation-chip-muted">{changeCarriageTypeIntoUkrainian(ticket.carriage_type)}</span>
                        {carriageClass && (
                            <span className={`ai-reservation-chip-class is-${classModifier(carriageClass)}`}>{carriageClass}</span>
                        )}
                    </span>
                    <span className="ai-reservation-chip">
                        Місце <b>{ticket.place_in_carriage}</b>
                        {reservation.berth && <span className="ai-reservation-chip-muted">{reservation.berth}</span>}
                    </span>
                </span>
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
