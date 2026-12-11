import React from 'react';
import { Modal, Tooltip } from 'antd';
import { CalendarOutlined, ClockCircleOutlined, EnvironmentOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { stationTitleIntoUkrainian } from "../../../../../SystemUtils/InterpreterMethodsAndDictionaries/StationsDictionary.js";
import './TrainScheduleModal.css';

const defineTripStopType = (train_stop) => {
    if(train_stop.is_final_trip_stop)
    {
        return "final-trip-stop";
    }
    else if(train_stop.is_start_trip_stop)
    {
        return "starting-trip-stop";
    }
    else if(train_stop.is_part_of_trip && !train_stop.is_final_trip_stop)
    {
        return "trip-segment";
    }
    else
    {
        return "non-trip-segment"
    }
}
const getTrainStopDuration = (train_stop, stopDuration) => {
    if(train_stop.arrival_time != null && train_stop.departure_time != null)
    {
        return stopDuration;
    }
    else if(train_stop.arrival_time == null)
    {
        return "Початкова";
    }
    else
    {
        return "Кінцева";
    }
}

// --- Лише форматування для шапки модалки ---
const formatTime = (time) => new Date(time).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});

const formatDuration = (from, to) => {
    if (!from || !to) return null;
    const minutes = Math.round((new Date(to) - new Date(from)) / 60000);
    if (!(minutes > 0)) return null;
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return hours > 0 ? `${hours} год ${String(rest).padStart(2, '0')} хв` : `${rest} хв`;
};

// «1 проміжна зупинка», «3 проміжні зупинки», «8 проміжних зупинок»
const pluralizeStops = (count) => {
    const lastTwo = count % 100;
    const last = count % 10;
    if (lastTwo >= 11 && lastTwo <= 14) return `${count} проміжних зупинок`;
    if (last === 1) return `${count} проміжна зупинка`;
    if (last >= 2 && last <= 4) return `${count} проміжні зупинки`;
    return `${count} проміжних зупинок`;
};

const TrainScheduleHeader = ({ trainRouteId, trainQualityClass, startingTitle, endingTitle, trainStops }) => {
    const firstStop = trainStops?.[0];
    const lastStop = trainStops?.[trainStops.length - 1];
    const departureDate = firstStop?.departure_time
        ? new Date(firstStop.departure_time).toLocaleDateString('uk-UA', {weekday: 'long', day: 'numeric', month: 'long'})
        : null;
    // Час і зупинки саме для поїздки пасажира (від посадки до висадки);
    // якщо поїздку не позначено — для всього маршруту
    const startTripIndex = trainStops?.findIndex(stop => stop.is_start_trip_stop) ?? -1;
    const finalTripIndex = trainStops?.findIndex(stop => stop.is_final_trip_stop) ?? -1;
    const hasTrip = startTripIndex !== -1 && finalTripIndex > startTripIndex;
    const tripStart = hasTrip ? trainStops[startTripIndex] : firstStop;
    const tripEnd = hasTrip ? trainStops[finalTripIndex] : lastStop;
    const tripDuration = formatDuration(tripStart?.departure_time, tripEnd?.arrival_time);
    const intermediateStopsCount = hasTrip
        ? finalTripIndex - startTripIndex - 1
        : Math.max((trainStops?.length ?? 0) - 2, 0);

    return (
        <div className="tsm-head">
            <div className="tsm-head-top">
                <span className="tsm-train">
                    <span className="tsm-train-number">{trainRouteId}</span>
                    {trainQualityClass && (
                        <span className={`tsm-train-class tsm-class-${String(trainQualityClass).toLowerCase()}`}>{trainQualityClass}</span>
                    )}
                </span>
                <span className="tsm-head-caption">Розклад руху поїзда</span>
            </div>
            <div className="tsm-route">
                <span>{startingTitle}</span>
                <ArrowRightOutlined className="tsm-route-arrow" />
                <span>{endingTitle}</span>
            </div>
            {trainStops && trainStops.length > 0 && (
                <div className="tsm-meta">
                    {departureDate && <span className="tsm-meta-chip"><CalendarOutlined /> {departureDate}</span>}
                    <span className="tsm-meta-chip">
                        <EnvironmentOutlined /> {intermediateStopsCount > 0 ? pluralizeStops(intermediateStopsCount) : 'без зупинок'}
                    </span>
                    {tripDuration && <span className="tsm-meta-chip"><ClockCircleOutlined /> у дорозі {tripDuration}</span>}
                </div>
            )}
        </div>
    );
};

//Refactored
const TrainScheduleModal = ({ visible, onClose, trainStops, trainRouteId, trainQualityClass, startingStationUkrainianTitle, endingStationUkraininTitle }) => {
    const classModifier = `tsm-class-${String(trainQualityClass ?? 'none').toLowerCase()}`;

    if(trainStops && trainStops.length > 0) {
        return (
            <Modal className="train-schedule-modal tsm-modal" onClose={onClose}
                   title={null}
                   open={visible}
                   onCancel={onClose}
                   footer={null}
                   width={600}
                   centered
                   zIndex={2000}
            >
                <TrainScheduleHeader
                    trainRouteId={trainRouteId}
                    trainQualityClass={trainQualityClass}
                    startingTitle={startingStationUkrainianTitle}
                    endingTitle={endingStationUkraininTitle}
                    trainStops={trainStops}
                />

                {/* Шапка колонок стоїть на місці, прокручується лише список станцій */}
                <div className="tsm-columns" aria-hidden="true">
                    <span className="tsm-col-time">Час</span>
                    <span />
                    <span>Станція</span>
                    <span className="tsm-col-stop">Зупинка</span>
                    <span className="tsm-col-distance">Відстань</span>
                </div>

                <ol className={`tsm-list ${classModifier}`}>
                    {trainStops.map((stop, index) => {
                        const arrival = stop.arrival_time ? formatTime(stop.arrival_time) : '—';
                        const departure = stop.departure_time ? formatTime(stop.departure_time) : '—';
                        const stopDuration = (stop.departure_time && stop.arrival_time)
                            ? `${(new Date(stop.departure_time) - new Date(stop.arrival_time)) / 60000} хв`
                            : '—';
                        const stopDistanceFromStartingStation = stop.distance_from_full_route_starting_station;
                        const stationTitle = stationTitleIntoUkrainian(stop.station_title);
                        const stopType = defineTripStopType(stop);
                        const distanceText = stopDistanceFromStartingStation != null ? `${stopDistanceFromStartingStation} км` : '—';
                        const isLast = index === trainStops.length - 1;

                        return (
                            <li key={index} className={`tsm-stop tsm-${stopType}${stop.is_part_of_trip ? ' tsm-in-trip' : ''}${isLast ? ' tsm-last' : ''}`}>
                                <div className="tsm-time">
                                    {arrival !== '—' && <span className="tsm-arrival">{arrival}</span>}
                                    {departure !== '—' && <span className="tsm-departure">{departure}</span>}
                                </div>
                                <div className="tsm-rail" aria-hidden="true">
                                    <span className="tsm-tail" />
                                    <span className="tsm-dot" />
                                </div>
                                <div className="tsm-station">
                                    <Tooltip title={stationTitle} mouseEnterDelay={0.6}>
                                        <span className="tsm-station-title">{stationTitle}</span>
                                    </Tooltip>
                                    {stop.is_start_trip_stop && <span className="tsm-badge">посадка</span>}
                                    {stop.is_final_trip_stop && <span className="tsm-badge">висадка</span>}
                                    {/* На телефоні зупинка й відстань показуються під назвою станції */}
                                    <span className="tsm-station-sub">{getTrainStopDuration(stop, stopDuration)} · {distanceText}</span>
                                </div>
                                <div className="tsm-stop-duration">{getTrainStopDuration(stop, stopDuration)}</div>
                                <div className="tsm-distance">{distanceText}</div>
                            </li>
                        );
                    })}
                </ol>
            </Modal>
        );
    }
    else
    {
        return (
            <Modal className="train-schedule-modal tsm-modal" onClose={onClose}
                       title={null}
                       open={visible}
                       onCancel={onClose}
                       footer={null}
                       width={600}
                       centered
                       zIndex={2000}
            >
                <TrainScheduleHeader
                    trainRouteId={trainRouteId}
                    trainQualityClass={trainQualityClass}
                    startingTitle={startingStationUkrainianTitle}
                    endingTitle={endingStationUkraininTitle}
                    trainStops={trainStops}
                />
                <div className="tsm-empty">Розклад руху поки недоступний</div>
            </Modal>
        );
    }
};
export default TrainScheduleModal;
