import React, {useState, useMemo} from 'react';
// Стара TrainTripCard.css лишається підключеною: її загальні класи (.time, .station тощо)
// можуть використовуватись іншими сторінками. Сама картка тепер на класах tsc-* (як у пошуку).
import '../../../../TrainTripsSearchResults/TrainRacesInfoSection/components/TrainTripCard/TrainTripCard.css';
import '../../../../TrainTripsSearchResults/TrainRacesInfoSection/components/TrainTripCard/TrainTripSearchCard.css';
import "./TrainTripTicketsCard.css";
import {stationTitleIntoUkrainian} from "../../../../../SystemUtils/InterpreterMethodsAndDictionaries/StationsDictionary.js";
import {Button} from 'antd';
import {ThunderboltOutlined, WalletOutlined, ScheduleOutlined, EnvironmentOutlined} from '@ant-design/icons';
import TrainScheduleModal
    from "../../../../TrainTripsSearchResults/TrainRacesInfoSection/components/TrainScheduleModal/TrainScheduleModal.jsx";
import SpeedometerComponent
    from "../../../../TrainTripsSearchResults/TrainRacesInfoSection/components/TrainTripCard/SpeedometerComponent/SpeedometerComponent.jsx";
import changeTrainRouteIdIntoUkrainian from "../../../../../SystemUtils/InterpreterMethodsAndDictionaries/TrainRoutesDictionary.js";
import changeTrainRouteBrandedNameIntoUkrainian from "../../../../../SystemUtils/InterpreterMethodsAndDictionaries/TrainBrandedNamesDictionary.js";

import SingleTicketLabel from '../SingleTicketLabel/SingleTicketLabel.jsx';
import TicketBookingModal from "../TicketBookingModal/TicketBookingModal.jsx";
import {
    trainSearchService
} from "../../../../TrainTripsSearchResults/TrainRacesInfoSection/services/TrainTripsSearchService.js";
import { SERVER_URL } from "../../../../../SystemUtils/ServerConnectionConfiguration/ConnectionConfiguration.js";

function formatTimeDate(dateStr) {
    const date = new Date(dateStr);
    const time = date.toLocaleTimeString("uk-UA", { hour: '2-digit', minute: '2-digit' });
    const day = date.toLocaleDateString("uk-UA", { day: "numeric", month: "long" });
    return { time, day };
}

function useNormalizedTrain(train) {
    if (!train) {
        return null;
    }

    return useMemo(() => {
        const depISO = train.trip_starting_station_departure_time || train.departure_time;
        const arrISO = train.trip_ending_station_arrival_time || train.arrival_time;
        const startStation = train.trip_starting_station_title;
        const endStation   = train.trip_ending_station_title;
        let duration = train.total_trip_duration || train.trip_duration;
        if (!duration && depISO && arrISO) {
            const ms = new Date(arrISO) - new Date(depISO);
            const h = Math.floor(ms / 36e5);
            const m = Math.round((ms % 36e5) / 6e4);
            duration = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:00`;
        }
        return {
            depISO,
            arrISO,
            startStation,
            endStation,
            duration: duration || "00:00:00",
            train_route_id: train.train_route_id,
            train_route_class: train.train_route_class,
            train_route_branded_name: train.train_route_branded_name,
            speed_on_trip: train.speed_on_trip,
            is_fastest: train.is_fastest,
            is_cheapest: train.is_cheapest,
            full_route_starting_station_title: train.full_route_starting_station_title || startStation,
            full_route_ending_station_title: train.full_route_ending_station_title || endStation,
            ticket_bookings_list: train.ticket_bookings_list || [],
            train_schedule: train.train_schedule,
            train_race_id: train.train_route_on_date_id,
        };
    }, [train]);
}

const QUALITY_CLASS_MODIFIERS = { S: "s", A: "a", B: "b", C: "c" };

// Стрічка в лівому верхньому куті — як на картці поїзда в пошуку
function TrainRibbon({ trainRouteId, qualityClass, brandedName }) {
    const ukrainianBrandedName = changeTrainRouteBrandedNameIntoUkrainian(brandedName);
    const qualityModifier = QUALITY_CLASS_MODIFIERS[qualityClass] ?? "default";
    return (
        <div className="tsc-ribbon tsc-ribbon-left">
            <span className="tsc-ribbon-item tsc-ribbon-number">{changeTrainRouteIdIntoUkrainian(trainRouteId)}</span>
            <span className={`tsc-ribbon-item tsc-ribbon-class tsc-ribbon-class-${qualityModifier}`} title={`Клас поїзда ${qualityClass}`}>
                {qualityClass}
            </span>
            {ukrainianBrandedName && (
                <span className="tsc-ribbon-item tsc-ribbon-branded">{ukrainianBrandedName}</span>
            )}
        </div>
    );
}

// Стрічка в правому верхньому куті: «Найшвидший» / «Найдешевший»
function TrainHighlightsRibbon({ isFastest, isCheapest }) {
    if (!isFastest && !isCheapest) {
        return null;
    }
    return (
        <div className="tsc-ribbon tsc-ribbon-right">
            {isFastest && (
                <span className="tsc-ribbon-item tsc-ribbon-fastest"><ThunderboltOutlined /> Найшвидший</span>
            )}
            {isCheapest && (
                <span className="tsc-ribbon-item tsc-ribbon-cheapest"><WalletOutlined /> Найдешевший</span>
            )}
        </div>
    );
}

function TrainTripTicketsCard({ train, onRefresh }) {
    const [isScheduleVisible, setIsScheduleVisible] = useState(false);
    const [isTicketBookingModalVisible, setIsTicketBookingModalVisible] = useState(false);
    const [initialTicketBookingIndex, setInitialTicketBookingIndex] = useState(0);
    const [fetchedSchedule, setFetchedSchedule] = useState(null);
    const [isScheduleLoading, setIsScheduleLoading] = useState(false);

    const tripInfo = useNormalizedTrain(train);
    if (!tripInfo) {
        return null;
    }
    const departure = formatTimeDate(tripInfo.depISO);
    const arrival   = formatTimeDate(tripInfo.arrISO);
    const handleOpenSchedule = async () => {
        setIsScheduleLoading(true);
        try
        {
            const scheduleData = await trainSearchService.GET_TRAIN_SCHEDULE_FROM_SERVER(tripInfo);
            setFetchedSchedule(scheduleData);
            setIsScheduleVisible(true);
        }
        catch(error) {
            console.error(error);
        }
        finally {
            setIsScheduleLoading(false);
        }
    }
    const handleTicketClick = (index) => {
        setInitialTicketBookingIndex(index);
        setIsTicketBookingModalVisible(true);
    };

    const ticketsCount = tripInfo.ticket_bookings_list.length;
    return (
        <article className="tsc-card ttc-card">
            <header className="tsc-header">
                <TrainRibbon
                    trainRouteId={tripInfo.train_route_id}
                    qualityClass={tripInfo.train_route_class}
                    brandedName={tripInfo.train_route_branded_name}
                />
                <TrainHighlightsRibbon isFastest={tripInfo.is_fastest === true} isCheapest={tripInfo.is_cheapest === true} />
            </header>

            <div className="tsc-times">
                <div className="tsc-time-block">
                    <span className="tsc-time-label">Відправлення</span>
                    <div className="tsc-time">{departure.time}</div>
                    <div className="tsc-date">{departure.day}</div>
                    <div className="tsc-station">{stationTitleIntoUkrainian(tripInfo.startStation)}</div>
                </div>
                <div className="tsc-journey">
                    <span className="tsc-duration">
                        {Math.floor(parseInt(tripInfo.duration.split(":")[0], 10))} год{" "}
                        {parseInt(tripInfo.duration.split(":")[1], 10)} хв
                    </span>
                    {typeof tripInfo.speed_on_trip !== "undefined" && (
                        <SpeedometerComponent speed={tripInfo.speed_on_trip} />
                    )}
                </div>
                <div className="tsc-time-block">
                    <span className="tsc-time-label">Прибуття</span>
                    <div className="tsc-time">{arrival.time}</div>
                    <div className="tsc-date">{arrival.day}</div>
                    <div className="tsc-station">{stationTitleIntoUkrainian(tripInfo.endStation)}</div>
                </div>
            </div>

            <div className="tsc-route-row">
                <Button className="tsc-route-button" icon={<ScheduleOutlined />} loading={isScheduleLoading} onClick={handleOpenSchedule}>
                    Розклад руху
                </Button>
                <div className="tsc-full-route">
                    <strong>{changeTrainRouteIdIntoUkrainian(tripInfo.train_route_id)}</strong>
                    {stationTitleIntoUkrainian(tripInfo.full_route_starting_station_title)} → {stationTitleIntoUkrainian(tripInfo.full_route_ending_station_title)}
                </div>
                <Button className="tsc-route-button" icon={<EnvironmentOutlined />} onClick={() => setIsScheduleVisible(true)}>
                    Карта маршруту
                </Button>
            </div>

            <div className="ttc-tickets">
                {ticketsCount > 0 && (
                    <div className="ttc-tickets-title">
                        Ваші квитки <span className="ttc-tickets-count">{ticketsCount}</span>
                    </div>
                )}
                <div className="ttc-tickets-row">
                    {ticketsCount > 0 ? (
                        tripInfo.ticket_bookings_list.map((ticket,index) => (
                            <SingleTicketLabel key={ticket.full_ticket_id} t={ticket} onClick={() => handleTicketClick(index)}/>
                        ))
                    ) : (
                        <span className="ttc-tickets-empty">Квитків у цьому поїзді немає</span>
                    )}
                </div>
            </div>

            <TrainScheduleModal
                visible={isScheduleVisible}
                onClose={() => setIsScheduleVisible(false)}
                trainStops={fetchedSchedule}
                trainQualityClass={tripInfo.train_route_class}
                trainRouteId={changeTrainRouteIdIntoUkrainian(tripInfo.train_route_id)}
                startingStationUkrainianTitle={stationTitleIntoUkrainian(tripInfo.full_route_starting_station_title)}
                endingStationUkraininTitle={stationTitleIntoUkrainian(tripInfo.full_route_ending_station_title)}
            />
            <TicketBookingModal
                visible={isTicketBookingModalVisible}
                onClose={() => setIsTicketBookingModalVisible(false)}
                tickets={tripInfo.ticket_bookings_list}
                initialIndex={initialTicketBookingIndex}
                onRefresh = {onRefresh}
            />
        </article>
    );
}
export default TrainTripTicketsCard;



// const handleOpenSchedule = async () => {
//     setIsScheduleLoading(true);
//     try {
//         const url = `${SERVER_URL}/Client-API/TrainSearch/get-train-schedule-for-train-race/${t.train_race_id}?starting_station_title=${t.startStation}&ending_station_title=${t.endStation}`;
//         const response = await fetch(url);
//
//         if (!response.ok) throw new Error("Не вдалося завантажити розклад");
//
//         const data = await response.json();
//         setFetchedSchedule(data); // Зберігаємо отриманий масив
//         setIsScheduleVisible(true); // Відкриваємо модалку
//     } catch (error) {
//         console.error(error);
//         message.error("Помилка при отриманні розкладу руху");
//     } finally {
//         setIsScheduleLoading(false);
//     }
// };
