// Частини квитка, спільні для карток броні й купівлі: поїзд із класом, маршрут із часом, місце.
// Стилі — у ReservationCard.css.
import { ArrowRightOutlined } from '@ant-design/icons';
import { formatDM_HM } from '../../../SystemUtils/InterpreterMethodsAndDictionaries/TimeFormaters.js';
import './ReservationCard.css';

// Кольори класів — як у кошику й на сторінці пошуку (S фіолетовий, A червоний, B зелений, C синій)
const classModifier = (qualityClass) =>
    ["S", "A", "B", "C"].includes(qualityClass) ? qualityClass.toLowerCase() : "default";

export function TrainBadge({ number, trainClass }) {
    return (
        <span className="ai-reservation-train">
            <span className="ai-reservation-train-number">{number}</span>
            {trainClass && (
                <span className={`ai-reservation-train-class is-${classModifier(trainClass)}`}>{trainClass}</span>
            )}
        </span>
    );
}

export function TripRoute({ from, to, departure, arrival }) {
    return (
        <div className="ai-reservation-route">
            <span className="ai-reservation-stop">
                <span className="ai-reservation-station">{from}</span>
                <span className="ai-reservation-time">{formatDM_HM(departure)}</span>
            </span>
            <ArrowRightOutlined className="ai-reservation-arrow" aria-hidden="true" />
            <span className="ai-reservation-stop">
                <span className="ai-reservation-station">{to}</span>
                {arrival && <span className="ai-reservation-time">{formatDM_HM(arrival)}</span>}
            </span>
        </div>
    );
}

export function SeatChips({ carriage, carriageType, carriageClass, place, berth }) {
    return (
        <span className="ai-reservation-chips">
            <span className="ai-reservation-chip">
                Вагон <b>{carriage}</b>
                <span className="ai-reservation-chip-muted">{carriageType}</span>
                {carriageClass && (
                    <span className={`ai-reservation-chip-class is-${classModifier(carriageClass)}`}>{carriageClass}</span>
                )}
            </span>
            <span className="ai-reservation-chip">
                Місце <b>{place}</b>
                {berth && <span className="ai-reservation-chip-muted">{berth}</span>}
            </span>
        </span>
    );
}
