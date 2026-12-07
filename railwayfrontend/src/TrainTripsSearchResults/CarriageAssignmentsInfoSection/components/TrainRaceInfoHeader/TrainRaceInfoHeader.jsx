import {Button, Skeleton, Space} from "antd";
import {ScheduleOutlined, ArrowRightOutlined} from "@ant-design/icons";
import "./TrainRaceInfoHeader.css";
import {
    stationTitleIntoUkrainian
} from "../../../../../SystemUtils/InterpreterMethodsAndDictionaries/StationsDictionary.js";
import {formatDM_HM} from "../../../../../SystemUtils/InterpreterMethodsAndDictionaries/TimeFormaters.js";
import React from "react";

const QUALITY_CLASS_MODIFIERS = { S: "s", A: "a", B: "b", C: "c" };

//January
function TrainRaceInfoHeader(
    {
        trainRouteId,
        startingStation,
        endingStation,
        startingStationDepartureTime,
        endingStationArrivalTime,
        trainRouteQualityClass,
        setTrainScheduleModalVisible,
        isLoading
    })
{
    const qualityModifier = QUALITY_CLASS_MODIFIERS[trainRouteQualityClass] ?? "default";
    return (
        <div className="train-race-info-toolbar">
            <div className="toolbar-left">
                {isLoading ? (
                    <Space size="middle">
                        <Skeleton.Button active size="small" style={{ width: 70, height: 26 }} />
                        <Skeleton.Input active size="small" style={{ width: 320, height: 22 }} />
                    </Space>
                ) : (
                    <>
                        <span className="train-race-ribbon">
                            <span className="train-race-ribbon-number">{trainRouteId}</span>
                            <span className={`train-race-ribbon-class train-race-ribbon-class-${qualityModifier}`}>
                                {trainRouteQualityClass}
                            </span>
                        </span>
                        <span className="train-race-stop">
                            <span className="train-race-station-title">{stationTitleIntoUkrainian(startingStation)}</span>
                            <span className="train-race-station-time">{formatDM_HM(startingStationDepartureTime)}</span>
                        </span>
                        <ArrowRightOutlined className="train-race-arrow" aria-label="до" />
                        <span className="train-race-stop">
                            <span className="train-race-station-title">{stationTitleIntoUkrainian(endingStation)}</span>
                            <span className="train-race-station-time">{formatDM_HM(endingStationArrivalTime)}</span>
                        </span>
                    </>
                )}
            </div>
            <div className="toolbar-right">
                <Button
                    className="train-schedule-bar-button"
                    icon={<ScheduleOutlined />}
                    onClick={() => setTrainScheduleModalVisible(true)}
                >
                    Розклад руху поїзда
                </Button>
            </div>
        </div>
    )
}
export default TrainRaceInfoHeader;
