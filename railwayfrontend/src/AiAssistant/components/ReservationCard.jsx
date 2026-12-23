// Картка тимчасової броні (artifact інструмента reserve_seat): місце, ціна, таймер і «Оформити».
// Вигляд — як квиток у кошику сайту (UserPotentialTicketCartPanel), лише компактніший.
// Стан бере з кошика сайту: якщо квиток звідти прибрали чи купили, кнопка зникає.
import { useEffect, useState } from 'react';
import { ArrowRightOutlined, CheckCircleFilled, ClockCircleOutlined } from '@ant-design/icons';
import { TicketTimer } from '../../../SystemUtils/UserTicketCart/TicketTimer/TicketTimer.jsx';
import { changeCarriageTypeIntoUkrainian } from '../../../SystemUtils/InterpreterMethodsAndDictionaries/CarriagesDictionaries.js';
import { isReservedInCart } from '../services/cartBridge.js';
import { SeatChips, TrainBadge, TripRoute } from './TicketParts.jsx';
import './ReservationCard.css';

function ReservationCard({ reservation, isPurchased, onCheckout }) {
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

    const isActive = isInCart && !isExpired && !isPurchased;
    let statusText = "Місце заброньовано";
    if (isPurchased) statusText = "Куплено";
    else if (isExpired) statusText = "Час броні минув";
    else if (!isInCart) statusText = "Уже не в кошику";

    return (
        <div className={`ai-reservation-card${isActive || isPurchased ? "" : " is-inactive"}`}>
            <div className="ai-reservation-top">
                <TrainBadge number={reservation.trainNumber} trainClass={ticket.train_route_quality_class} />
                <span className="ai-reservation-status">
                    {isActive || isPurchased ? <CheckCircleFilled aria-hidden="true" /> : <ClockCircleOutlined aria-hidden="true" />}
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

            <TripRoute
                from={reservation.tripFrom}
                to={reservation.tripTo}
                departure={ticket.trip_starting_station_departure_time}
                arrival={ticket.trip_ending_station_arrival_time}
            />

            <div className="ai-reservation-bottom">
                <SeatChips
                    carriage={ticket.carriage_position_in_squad}
                    carriageType={changeCarriageTypeIntoUkrainian(ticket.carriage_type)}
                    carriageClass={ticket.carriage_quality_class}
                    place={ticket.place_in_carriage}
                    berth={reservation.berth}
                />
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
