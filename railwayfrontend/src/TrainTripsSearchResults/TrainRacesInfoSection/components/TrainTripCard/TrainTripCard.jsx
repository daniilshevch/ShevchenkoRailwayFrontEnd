import React, {useState} from 'react';
import './TrainTripSearchCard.css';
import CarriageTypeButton from './CarriageTypeButton/CarriageTypeButton.jsx';
import {stationTitleIntoUkrainian} from "../../../../../SystemUtils/InterpreterMethodsAndDictionaries/StationsDictionary.js";
import {Button} from 'antd';
import {ThunderboltOutlined, WalletOutlined, ScheduleOutlined, EnvironmentOutlined} from '@ant-design/icons';
import TrainScheduleModal from '../TrainScheduleModal/TrainScheduleModal.jsx';
import SpeedometerComponent from './SpeedometerComponent/SpeedometerComponent.jsx';
import changeTrainRouteIdIntoUkrainian from "../../../../../SystemUtils/InterpreterMethodsAndDictionaries/TrainRoutesDictionary.js";
import changeTrainRouteBrandedNameIntoUkrainian from "../../../../../SystemUtils/InterpreterMethodsAndDictionaries/TrainBrandedNamesDictionary.js";

// Стилі картки — у TrainTripSearchCard.css (класи tsc-*).
// TrainTripCard.css лишився для сторінки «Мої квитки», яка використовує старі класи.

//January
function formatTimeDate(dateStr) {
    const date = new Date(dateStr);
    const time = date.toLocaleTimeString("uk-UA", { hour: '2-digit', minute: '2-digit' });
    const day = date.toLocaleDateString("uk-UA", { day: "numeric", month: "long" });
    return { time, day };
}

function formatTripDuration(totalTripDuration) {
    const [hours, minutes] = totalTripDuration.split(":");
    return `${Math.floor(parseInt(hours))} год ${parseInt(minutes)} хв`;
}

const QUALITY_CLASS_MODIFIERS = { S: "s", A: "a", B: "b", C: "c" };

// Стрічка в лівому верхньому куті: номер поїзда, клас поїзда, фірмова назва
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

function TrainTripCard({ train, showWithoutFreePlaces })
{
    const [isScheduleVisible, setIsScheduleVisible] = useState(false);
    const departure = formatTimeDate(train.trip_starting_station_departure_time);
    const arrival = formatTimeDate(train.trip_ending_station_arrival_time);
    return (
        <article className="tsc-card">
            <header className="tsc-header">
                <TrainRibbon
                    trainRouteId={train.train_route_id}
                    qualityClass={train.train_route_class}
                    brandedName={train.train_route_branded_name}
                />
                <TrainHighlightsRibbon isFastest={train.is_fastest === true} isCheapest={train.is_cheapest === true} />
            </header>

            <div className="tsc-times">
                <div className="tsc-time-block">
                    <span className="tsc-time-label">Відправлення</span>
                    <div className="tsc-time">{departure.time}</div>
                    <div className="tsc-date">{departure.day}</div>
                    <div className="tsc-station">{stationTitleIntoUkrainian(train.trip_starting_station_title)}</div>
                </div>
                <div className="tsc-journey">
                    <span className="tsc-duration">{formatTripDuration(train.total_trip_duration)}</span>
                    <SpeedometerComponent speed={train.average_speed_on_trip} />
                </div>
                <div className="tsc-time-block">
                    <span className="tsc-time-label">Прибуття</span>
                    <div className="tsc-time">{arrival.time}</div>
                    <div className="tsc-date">{arrival.day}</div>
                    <div className="tsc-station">{stationTitleIntoUkrainian(train.trip_ending_station_title)}</div>
                </div>
            </div>

            <div className="tsc-route-row">
                <Button className="tsc-route-button" icon={<ScheduleOutlined />} onClick={() => setIsScheduleVisible(true)}>
                    Розклад руху
                </Button>
                <div className="tsc-full-route">
                    <strong>{changeTrainRouteIdIntoUkrainian(train.train_route_id)}</strong>
                    {stationTitleIntoUkrainian(train.full_route_starting_station_title)} → {stationTitleIntoUkrainian(train.full_route_ending_station_title)}
                </div>
                <Button className="tsc-route-button" icon={<EnvironmentOutlined />} onClick={() => setIsScheduleVisible(true)}>
                    Карта маршруту
                </Button>
            </div>

            <div className="tsc-carriages">
                {train.grouped_carriage_statistics_list &&
                    Object.entries(train.grouped_carriage_statistics_list).filter(([, classStats]) => showWithoutFreePlaces || classStats.free_places > 0).map(([type, classStats]) => (
                        <CarriageTypeButton
                            key={type}
                            trainRaceId={train.train_race_id}
                            startStation={train.trip_starting_station_title}
                            endStation={train.trip_ending_station_title}
                            type={type}
                            classStats={classStats}
                            generalTrainRaceInfo={train}
                            showWithoutFreePlaces = {showWithoutFreePlaces}
                        />
                    ))}
            </div>
            <TrainScheduleModal
                visible={isScheduleVisible}
                onClose={() => setIsScheduleVisible(false)}
                trainStops={train.train_schedule}
                trainQualityClass={train.train_route_class}
                trainRouteId={changeTrainRouteIdIntoUkrainian(train.train_route_id)}
                startingStationUkrainianTitle={stationTitleIntoUkrainian(train.full_route_starting_station_title)}
                endingStationUkraininTitle={stationTitleIntoUkrainian(train.full_route_ending_station_title)}
            />
        </article>
    );
}
export default TrainTripCard;
