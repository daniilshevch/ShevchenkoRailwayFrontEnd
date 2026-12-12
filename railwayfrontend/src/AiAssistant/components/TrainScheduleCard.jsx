// Компактна картка розкладу рейсу в чаті (artifact інструмента get_train_schedule).
// Як модалка «Розклад руху поїзда» на сторінці пошуку, але за замовчуванням лише відрізок
// поїздки пасажира; решту маршруту відкриває кнопка «Весь маршрут».
// Колір лінії — колір класу поїзда (як у модалці): S фіолетовий, A червоний, B зелений, C синій.
import { useState } from 'react';
import './TrainScheduleCard.css';

const classModifier = (qualityClass) =>
    ["S", "A", "B", "C"].includes(qualityClass) ? qualityClass.toLowerCase() : "default";

const formatTripDate = (isoDate, dayOffset = 0) => {
    const date = new Date(`${isoDate}T00:00:00`);
    if (Number.isNaN(date.getTime())) return isoDate;
    date.setDate(date.getDate() + dayOffset);
    return date.toLocaleDateString("uk-UA", { weekday: "long", day: "numeric", month: "long" });
};

const intermediateStopsText = (count) => {
    if (count === 0) return "без проміжних зупинок";
    const lastTwo = count % 100;
    const last = count % 10;
    if (last === 1 && lastTwo !== 11) return `${count} проміжна зупинка`;
    if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return `${count} проміжні зупинки`;
    return `${count} проміжних зупинок`;
};

const stopTitle = (stop) => [
    stop.arrivalTime && `прибуття ${stop.arrivalTime}`,
    stop.departureTime && `відправлення ${stop.departureTime}`,
].filter(Boolean).join(" · ");

const ROLE_BADGES = { start: "посадка", end: "висадка" };

// dayLabel — на цій зупинці почалася нова доба: над рядком пунктир з датою (не займає місця)
const ScheduleStop = ({ stop, dayLabel }) => {
    const classes = [
        "ai-schedule-stop",
        stop.inTrip ? "is-trip" : "is-outside",
        stop.tripRole ? `is-${stop.tripRole}` : "",
        dayLabel ? "is-new-day" : "",
    ].filter(Boolean).join(" ");
    return (
        <li className={classes} title={stopTitle(stop)} data-day={dayLabel || undefined}>
            {/* як у модалці: прибуття зверху, відправлення під ним (на початку/кінці маршруту — один час) */}
            <span className="ai-schedule-time">
                {stop.arrivalTime && <span className="ai-schedule-arrival">{stop.arrivalTime}</span>}
                {stop.departureTime && <span className="ai-schedule-departure">{stop.departureTime}</span>}
            </span>
            <span className="ai-schedule-dot" aria-hidden="true" />
            <span className="ai-schedule-station">
                <span className="ai-schedule-station-name">{stop.station}</span>
                {ROLE_BADGES[stop.tripRole] && (
                    <span className="ai-schedule-badge">{ROLE_BADGES[stop.tripRole]}</span>
                )}
            </span>
            <span className="ai-schedule-stay">{stop.stopMinutes ? `${stop.stopMinutes} хв` : ""}</span>
            <span className="ai-schedule-km">{stop.km} км</span>
        </li>
    );
};

const TrainScheduleCard = ({ schedule }) => {
    const [showAll, setShowAll] = useState(false);
    const tripStops = schedule.stops.filter((stop) => stop.inTrip);
    const hasTrip = tripStops.length > 0;
    const visibleStops = showAll || !hasTrip ? schedule.stops : tripStops;
    const hiddenCount = schedule.stops.length - tripStops.length;
    const { trainClass } = schedule;

    return (
        <div className={`ai-schedule-card is-class-${classModifier(trainClass)}`}>
            <div className="ai-train-card-header">
                <div className="ai-train-ribbon">
                    <span className="ai-train-number">{schedule.trainNumber}</span>
                    {trainClass && (
                        <span className={`ai-train-class is-${classModifier(trainClass)}`} title={`Клас поїзда ${trainClass}`}>
                            {trainClass}
                        </span>
                    )}
                    <span className="ai-schedule-label">Розклад руху</span>
                </div>
            </div>

            <div className="ai-schedule-title">
                {hasTrip ? <>{schedule.tripFrom} <span>→</span> {schedule.tripTo}</> : schedule.route}
            </div>
            <div className="ai-schedule-meta">
                <span>{formatTripDate(schedule.tripDate)}</span>
                {hasTrip && <span>{intermediateStopsText(schedule.intermediateStops)}</span>}
                {schedule.tripDuration && <span>у дорозі {schedule.tripDuration}</span>}
            </div>

            <ol className="ai-schedule-stops">
                {visibleStops.map((stop, index) => {
                    const previous = visibleStops[index - 1];
                    // замість «+1» біля кожного часу — пунктир з датою там, де починається нова доба
                    const dayChanged = previous && previous.dayOffset !== stop.dayOffset;
                    return (
                        <ScheduleStop
                            key={`${stop.station}-${stop.km}`}
                            stop={stop}
                            dayLabel={dayChanged ? formatTripDate(schedule.tripDate, stop.dayOffset) : null}
                        />
                    );
                })}
            </ol>

            {hasTrip && hiddenCount > 0 && (
                <button type="button" className="ai-schedule-toggle" onClick={() => setShowAll((value) => !value)}>
                    {showAll ? "Лише моя поїздка" : `Весь маршрут ${schedule.route} · ще ${hiddenCount}`}
                </button>
            )}
        </div>
    );
};

export default TrainScheduleCard;
