import React, { useState, useEffect, useCallback } from 'react';
import { Button, Select, DatePicker, InputNumber, Space, Row, Col, ConfigProvider, theme } from 'antd';
import { ReloadOutlined, LoginOutlined, LogoutOutlined, WarningOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import BoardTable from '../BoardTable.jsx';
import './StationBoard.css';

import {
    stationsList,
    stationTitleIntoUkrainian
} from "../../../SystemUtils/InterpreterMethodsAndDictionaries/StationsDictionary.js";
import changeTrainRouteIdIntoUkrainian from "../../../SystemUtils/InterpreterMethodsAndDictionaries/TrainRoutesDictionary.js";
import { SERVER_URL } from "../../../SystemUtils/ServerConnectionConfiguration/ConnectionConfiguration.js";

const stationOptions = stationsList.map((station) => ({
    value: station.english,
    label: station.ukrainian
}));

const mapBoardRows = (data, timeField, keyPrefix) => data
    .filter(item => item[timeField] !== null)
    .map(item => ({
        key: `${keyPrefix}-${item.train_race_id}`,
        id: changeTrainRouteIdIntoUkrainian(item.train_route_id),
        route: `${stationTitleIntoUkrainian(item.full_route_starting_station_title)} → ${stationTitleIntoUkrainian(item.full_route_ending_station_title)}`,
        time: dayjs(item[timeField]).format('HH:mm'),
        platform: '—',
        delay: 0
    }))
    .sort((a, b) => a.time.localeCompare(b.time));

// Табло темне, тому елементи Ant Design всередині нього (поля, випадні списки) теж у темній темі
const boardTheme = {
    algorithm: theme.darkAlgorithm,
    token: {
        colorPrimary: '#d4e157',
        colorBgContainer: '#1f242c',
        colorBgElevated: '#232932',
        colorBorder: 'rgba(255, 255, 255, 0.16)',
        borderRadius: 10,
        controlHeight: 42,
        fontFamily: "'Inter', 'Segoe UI', sans-serif",
    },
};

const StationBoard = () => {
    const [selectedStation, setSelectedStation] = useState("Odesa-Holovna");
    const [searchTime, setSearchTime] = useState(dayjs());
    const [leftInterval, setLeftInterval] = useState(2);
    const [rightInterval, setRightInterval] = useState(2);
    const [liveTime, setLiveTime] = useState(dayjs());
    const [isLoading, setIsLoading] = useState(false);
    const [hasError, setHasError] = useState(false);
    const [boardStation, setBoardStation] = useState(selectedStation);

    const [departures, setDepartures] = useState([]);
    const [arrivals, setArrivals] = useState([]);

    useEffect(() => {
        const timer = setInterval(() => setLiveTime(dayjs()), 1000);
        return () => clearInterval(timer);
    }, []);

    const handleSearch = useCallback(async () => {
        setIsLoading(true);
        setHasError(false);
        try {
            const timeParam = encodeURIComponent(searchTime.format('YYYY-MM-DDTHH:mm:ss'));
            const url = `${SERVER_URL}/Client-API/TrainSearch/Search-Train-Routes-Through-Station/${selectedStation}?time=${timeParam}&left_interval=${leftInterval ?? 0}&right_interval=${rightInterval ?? 0}`;

            const response = await fetch(url);
            if (!response.ok) throw new Error("Помилка при завантаженні даних з сервера");

            const data = await response.json();
            setDepartures(mapBoardRows(data, 'departure_time_from_current_stop', 'dep'));
            setArrivals(mapBoardRows(data, 'arrival_time_to_current_stop', 'arr'));
            setBoardStation(selectedStation);
        } catch {
            setDepartures([]);
            setArrivals([]);
            setHasError(true);
        } finally {
            setIsLoading(false);
        }
    }, [selectedStation, searchTime, leftInterval, rightInterval]);

    useEffect(() => {
        handleSearch();
        // Табло завантажується автоматично лише при першому відкритті, далі — кнопкою «Оновити»
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const renderColumn = (rows, type) => {
        if (hasError) {
            return (
                <div className="board-state">
                    <WarningOutlined className="board-state-icon warning" />
                    <span>Не вдалося отримати дані для табло</span>
                    <Button size="small" ghost onClick={handleSearch} loading={isLoading}>Спробувати ще</Button>
                </div>
            );
        }
        if (!isLoading && rows.length === 0) {
            return (
                <div className="board-state">
                    <span>{type === 'arrival' ? 'Прибуттів' : 'Відправлень'} у цьому інтервалі немає</span>
                </div>
            );
        }
        return <BoardTable data={rows} type={type} />;
    };

    return (
        <ConfigProvider theme={boardTheme}>
            <div className="board-container">
                <header className="board-header">
                    <div className="board-station">
                        <span className="board-station-label">Станція</span>
                        <h3 className="board-station-title">{stationTitleIntoUkrainian(boardStation)}</h3>
                    </div>

                    <div className="clocks-container">
                        <div className="clock-wrapper live-theme">
                            <span className="clock-label">Поточний час</span>
                            <span className="digital-clock">{liveTime.format('HH:mm:ss')}</span>
                            <span className="clock-date">{liveTime.format('DD.MM.YYYY')}</span>
                        </div>
                        <div className="clock-wrapper search-theme">
                            <span className="clock-label">Час пошуку</span>
                            <span className="digital-clock">{searchTime.format('HH:mm')}</span>
                            <span className="clock-date">{searchTime.format('DD.MM.YYYY')}</span>
                        </div>
                    </div>
                </header>

                <div className="board-controls">
                    <label className="control-item control-station">
                        <span className="control-label">Станція</span>
                        <Select
                            showSearch
                            value={selectedStation}
                            onChange={setSelectedStation}
                            className="board-select"
                            options={stationOptions}
                            optionFilterProp="label"
                        />
                    </label>

                    <label className="control-item">
                        <span className="control-label">Дата та час</span>
                        <DatePicker
                            showTime
                            value={searchTime}
                            onChange={(val) => val && setSearchTime(val)}
                            className="board-datepicker"
                            format="DD.MM.YYYY HH:mm"
                            allowClear={false}
                        />
                    </label>

                    <div className="control-item">
                        <span className="control-label">Інтервал, год</span>
                        <Space.Compact className="board-interval">
                            <InputNumber
                                aria-label="Годин до часу пошуку"
                                prefix="−"
                                value={leftInterval}
                                onChange={setLeftInterval}
                                min={0} max={24}
                            />
                            <InputNumber
                                aria-label="Годин після часу пошуку"
                                prefix="+"
                                value={rightInterval}
                                onChange={setRightInterval}
                                min={0} max={24}
                            />
                        </Space.Compact>
                    </div>

                    <Button
                        type="primary"
                        icon={<ReloadOutlined />}
                        onClick={handleSearch}
                        loading={isLoading}
                        className="board-search-btn"
                    >
                        Оновити табло
                    </Button>
                </div>

                <Row gutter={[32, 32]} className="board-content">
                    <Col xs={24} lg={12}>
                        <div className="column-header arrival-theme">
                            <LoginOutlined /> Прибуття
                        </div>
                        {renderColumn(arrivals, 'arrival')}
                    </Col>
                    <Col xs={24} lg={12}>
                        <div className="column-header departure-theme">
                            <LogoutOutlined /> Відправлення
                        </div>
                        {renderColumn(departures, 'departure')}
                    </Col>
                </Row>

                <footer className="board-footer">
                    Дані отримуються безпосередньо з системи керування залізницею
                </footer>
            </div>
        </ConfigProvider>
    );
};

export default StationBoard;
