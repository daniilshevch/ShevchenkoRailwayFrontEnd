import React, { useRef, useState } from 'react';
import { Form, AutoComplete, DatePicker, Button, message, Input, ConfigProvider, Tooltip } from 'antd';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import 'dayjs/locale/uk';
import locale from 'antd/locale/uk_UA';
import { SwapOutlined, EnvironmentOutlined, CalendarOutlined, SearchOutlined } from '@ant-design/icons';
import { stationsList } from "../../../../SystemUtils/InterpreterMethodsAndDictionaries/StationsDictionary.js";
import { ALLOW_PAST_DATES_IN_TRIP_SEARCH } from "../../../../SystemUtils/ServerConnectionConfiguration/ProgramFunctioningConfiguration/ProgramFunctioningConfiguration.js";
import './TripsSearchForm.css';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(customParseFormat);
dayjs.locale('uk');

const options = stationsList.map((station) => ({ value: station.ukrainian, label: station.ukrainian }));

const popularRoutes = [
    { from: "Львів", to: "Одеса-Головна" },
    { from: "Тернопіль", to: "Львів" },
    { from: "Івано-Франківськ", to: "Яремче" },
    { from: "Ужгород", to: "Львів" },
];

const isPastDate = (current) => current && current < dayjs().startOf('day');
const disabledTripDate = ALLOW_PAST_DATES_IN_TRIP_SEARCH ? undefined : isPastDate;

const TripSearchForm = ({ initialStartStation = "", initialEndStation = "", initialTripDate = "" }) => {
    const navigate = useNavigate();
    const [messageApi, contextHolder] = message.useMessage();
    const [form] = Form.useForm();

    const startRef = useRef(null);
    const endRef = useRef(null);
    const dateRef = useRef(null);
    const [dateOpen, setDateOpen] = useState(false);

    const handleStationSwap = () => {
        const startStationUkrainian = (form.getFieldValue("startStationUkrainian") || "").trim();
        const endStationUkrainian = (form.getFieldValue("endStationUkrainian") || "").trim();
        form.setFieldsValue({ startStationUkrainian: endStationUkrainian, endStationUkrainian: startStationUkrainian });
    };

    const handlePopularRouteSelect = (route) => {
        form.setFieldsValue({ startStationUkrainian: route.from, endStationUkrainian: route.to });
        if (!form.getFieldValue("date")) {
            setDateOpen(true);
            dateRef.current?.focus();
        }
    };

    const onFinish = (values) => {
        const { startStationUkrainian, endStationUkrainian, date } = values;
        const startStation = stationsList.find(station => station.ukrainian === startStationUkrainian)?.english;
        const endStation = stationsList.find(station => station.ukrainian === endStationUkrainian)?.english;
        if (!startStation || !endStation) {
            messageApi.error("Оберіть станції зі списку підказок");
            return;
        }
        const departureDate = dayjs(date).format('YYYY-MM-DD');
        const url = `/search-trips/${encodeURIComponent(startStation)}/${encodeURIComponent(endStation)}?departure-date=${departureDate}`;
        navigate(url);
    }

    return (
        <>
            {contextHolder}
            <ConfigProvider
                locale={locale}
                theme={{
                    token: {
                        colorPrimary: '#0052cc',
                        borderRadius: 12,
                        fontFamily: "'Inter', 'Segoe UI', sans-serif",
                    }
                }}
            >
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={onFinish}
                    initialValues={{
                        startStationUkrainian: stationsList.find(s => s.english === initialStartStation)?.ukrainian || "",
                        endStationUkrainian: stationsList.find(s => s.english === initialEndStation)?.ukrainian || "",
                        date: initialTripDate ? dayjs(initialTripDate) : null
                    }}
                    className="trips-search-form"
                >
                    <div className="form-header">
                        <h2 className="form-title">Пошук квитків</h2>
                        <p className="form-subtitle">Оберіть маршрут і дату поїздки</p>
                    </div>

                    <div className="trip-search-stations">
                        <Form.Item
                            label="Звідки"
                            name="startStationUkrainian"
                            rules={[{ required: true, message: 'Вкажіть станцію відправлення' }]}
                        >
                            <AutoComplete
                                ref={startRef}
                                spellCheck={false}
                                options={options}
                                classNames={{ popup: "trips-autocomplete-dropdown" }}
                                filterOption={(inputValue, option) =>
                                    option?.value?.toLowerCase().includes(inputValue.trim().toLowerCase())
                                }
                                onSelect={() => endRef.current?.focus()}
                                onKeyDown={(event) => { if (event.key === "Enter") endRef.current?.focus(); }}
                            >
                                <Input
                                    size="large"
                                    prefix={<EnvironmentOutlined className="input-icon" />}
                                    placeholder="Звідки їдемо?"
                                />
                            </AutoComplete>
                        </Form.Item>

                        <div className="destination-field">
                            <Tooltip title="Поміняти станції місцями" placement="left">
                                <button
                                    type="button"
                                    aria-label="Поміняти станції місцями"
                                    onClick={handleStationSwap}
                                    className="trip-search-swap-btn"
                                >
                                    <SwapOutlined rotate={90} />
                                </button>
                            </Tooltip>

                            <Form.Item
                                label="Куди"
                                name="endStationUkrainian"
                                rules={[{ required: true, message: 'Вкажіть станцію призначення' }]}
                            >
                                <AutoComplete
                                    ref={endRef}
                                    spellCheck={false}
                                    options={options}
                                    classNames={{ popup: "trips-autocomplete-dropdown" }}
                                    filterOption={(inputValue, option) =>
                                        option?.value?.toLowerCase().includes(inputValue.trim().toLowerCase())
                                    }
                                    onSelect={() => {
                                        setDateOpen(true);
                                        dateRef.current?.focus();
                                    }}
                                >
                                    <Input
                                        size="large"
                                        prefix={<EnvironmentOutlined className="input-icon" />}
                                        placeholder="Куди прямуємо?"
                                    />
                                </AutoComplete>
                            </Form.Item>
                        </div>
                    </div>

                    <Form.Item
                        label="Дата відправлення"
                        name="date"
                        spellCheck={false}
                        rules={[{ required: true, message: 'Оберіть дату відправлення' }]}
                    >
                        <DatePicker
                            size="large"
                            ref={dateRef}
                            open={dateOpen}
                            onOpenChange={(o) => setDateOpen(o)}
                            format="dddd, DD MMMM YYYY"
                            disabledDate={disabledTripDate}
                            placeholder="Оберіть дату"
                            style={{ width: '100%' }}
                            suffixIcon={<CalendarOutlined className="input-icon" />}
                        />
                    </Form.Item>

                    <Button
                        type="primary"
                        htmlType="submit"
                        block
                        size="large"
                        className="search-submit-btn"
                        icon={<SearchOutlined />}
                    >
                        Знайти квитки
                    </Button>

                    <div className="popular-routes">
                        <span className="popular-routes-label">Популярні напрямки</span>
                        <div className="popular-routes-list">
                            {popularRoutes.map((route) => (
                                <button
                                    key={`${route.from}-${route.to}`}
                                    type="button"
                                    className="popular-route-chip"
                                    onClick={() => handlePopularRouteSelect(route)}
                                >
                                    {route.from} → {route.to}
                                </button>
                            ))}
                        </div>
                    </div>
                </Form>
            </ConfigProvider>
        </>
    );
}

export default TripSearchForm;