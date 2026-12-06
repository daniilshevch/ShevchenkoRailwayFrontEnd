import React from 'react';
import { Tooltip } from 'antd';
import { FaSnowflake } from "react-icons/fa";
import { IoWifi } from "react-icons/io5";
import { FaShower } from "react-icons/fa6";
import { GrCafeteria } from "react-icons/gr";
import { TbDisabled } from "react-icons/tb";
import { GiElectricalSocket } from "react-icons/gi";
import {
    changeCarriageTypeIntoUkrainian
} from "../../../../../../SystemUtils/InterpreterMethodsAndDictionaries/CarriagesDictionaries.js";
import "./CarriageInfoPanel.css";

// Підказки для бейджа класу вагона (кирилиця в «В» і «С» — як було раніше)
const CLASS_TOOLTIPS = { S: "Клас S", A: "Клас A", B: "Клас В", C: "Клас С" };

// Плитка зручності: кольорова, якщо є, сіра — якщо немає
function FeatureTile({ title, isAvailable, color, children }) {
    return (
        <Tooltip title={title}>
            <span
                className={`cip-feature${isAvailable ? '' : ' is-off'}`}
                style={isAvailable ? { color } : undefined}
            >
                {children}
            </span>
        </Tooltip>
    );
}

function CarriageInfoPanel({ carriageNumber, type, qualityClass, features, freePlaces, totalPlaces, price }) {
    const qualityModifier = CLASS_TOOLTIPS[qualityClass] ? qualityClass.toLowerCase() : null;
    return (
        <div className="cip-panel">
            {/* 1. Клас, номер і ціна */}
            <div className="cip-head">
                {qualityModifier && (
                    <Tooltip title={CLASS_TOOLTIPS[qualityClass]}>
                        <span className={`cip-class-badge cip-class-${qualityModifier}`}>{qualityClass}</span>
                    </Tooltip>
                )}
                <div className="cip-title-block">
                    <span className="cip-title">Вагон №{carriageNumber}</span>
                    <span className="cip-price">{price}₴</span>
                </div>
            </div>

            {/* 2. Тип і місця */}
            <div className="cip-tags">
                <span className="cip-tag cip-tag-type">{changeCarriageTypeIntoUkrainian(type)}</span>
                <span className={`cip-tag ${freePlaces > 0 ? 'cip-tag-free' : 'cip-tag-full'}`}>
                    Місця: {freePlaces}/{totalPlaces}
                </span>
            </div>

            {/* 3. Зручності 3x2 */}
            <div className="cip-features">
                <FeatureTile
                    title={features.air_conditioning ? "Вагон обладнано кондиціонером" : "Кондиціонер в вагоні відсутній"}
                    isAvailable={features.air_conditioning}
                    color="cornflowerblue"
                >
                    <FaSnowflake />
                </FeatureTile>
                <FeatureTile
                    title={features.wifi_availability ? "В вагоні доступний Wi-Fi" : "Wi-Fi у вагоні відсутній"}
                    isAvailable={features.wifi_availability}
                    color="seagreen"
                >
                    <IoWifi />
                </FeatureTile>
                <FeatureTile
                    title={features.shower_availability ? "В вагоні можна скористатись душем" : "В вагоні не можна скористатись душем"}
                    isAvailable={features.shower_availability}
                    color="#00bcd4"
                >
                    <FaShower />
                </FeatureTile>
                <FeatureTile
                    title={features.food_availability ? "В вагон можна замовити харчування з вагону-ресторану" : "Харчування (відсутнє)"}
                    isAvailable={features.food_availability}
                    color="darkorange"
                >
                    <GrCafeteria />
                </FeatureTile>
                <FeatureTile
                    title={features.is_inclusive ? "Вагон є інклюзивним" : "Вагон не є інклюзивним"}
                    isAvailable={features.is_inclusive}
                    color="seagreen"
                >
                    <TbDisabled />
                </FeatureTile>
                <FeatureTile title="Розетки" isAvailable color="mediumpurple">
                    <GiElectricalSocket />
                </FeatureTile>
            </div>
        </div>
    );
}

export default CarriageInfoPanel;
