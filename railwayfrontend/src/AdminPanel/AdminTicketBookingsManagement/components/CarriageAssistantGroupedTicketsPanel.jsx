import React from 'react';
import { Card, Table, Collapse, Empty, Button, Tabs, Tooltip } from 'antd';
import {
    UserOutlined,
    EnvironmentOutlined,
    CheckCircleOutlined,
    LoginOutlined,
    LogoutOutlined,
    ClockCircleOutlined,
    RollbackOutlined
} from '@ant-design/icons';
import {
    stationTitleIntoUkrainian
} from "../../../../SystemUtils/InterpreterMethodsAndDictionaries/StationsDictionary.js";
import {
    changeCarriageTypeIntoUkrainian
} from "../../../../SystemUtils/InterpreterMethodsAndDictionaries/CarriagesDictionaries.js";
import {
    changeTicketBookingServerStatusIntoUkrainian
} from "../../../../SystemUtils/InterpreterMethodsAndDictionaries/TicketBookingStatusDictionary.js";

const { Panel } = Collapse;

// Колір плашки статусу квитка (лише відображення)
const TICKET_STATUS_CHIP = {
    Booking_In_Progress: 'adm-chip--gold',
    Booked_And_Used: 'adm-chip--blue',
    Returned: 'adm-chip--red'
};

const TICKET_STATUS_ICON = {
    Booking_In_Progress: <ClockCircleOutlined />,
    Returned: <RollbackOutlined />
};

// «АРХІВНИЙ» → «Архівний»
const toSentenceCase = (text) => text ? text.charAt(0) + text.slice(1).toLowerCase() : text;

const getInitials = (info) =>
    `${info.passenger_surname?.charAt(0) || ''}${info.passenger_name?.charAt(0) || ''}`.toUpperCase();

const CarriageAssistantGroupedTicketsPanel = ({ data, isArrivalMode, onModeChange, trainRaceId, onVerifyTicket }) => {
    if (!data) return (
        <Card className="adm-page-card">
            <Empty description="Дані про бронювання відсутні" />
        </Card>
    );

    const { passenger_carriage_bookings_info, ticket_groups_by_starting_station, ticket_groups_by_ending_station } = data;
    const currentGroups = isArrivalMode ? ticket_groups_by_ending_station : ticket_groups_by_starting_station;

    // Візуальна тема: посадка — зелена, висадка — помаранчева
    const modeKey = isArrivalMode ? 'alight' : 'board';
    const oppositeModeKey = isArrivalMode ? 'board' : 'alight';

    // Продані квитки у вагоні (повернені бекенд уже не повертає; тимчасові резервації не рахуємо).
    // Одне місце може мати кілька квитків на різних ділянках маршруту.
    const placesWithTickets = (passenger_carriage_bookings_info.places_availability_list || [])
        .filter(place => place.passenger_trip_info && place.passenger_trip_info.length > 0);
    const soldTicketsCount = placesWithTickets
        .flatMap(place => place.passenger_trip_info)
        .filter(trip => trip.ticket_status !== 'Booking_In_Progress')
        .length;
    const totalPlaces = passenger_carriage_bookings_info.total_places;

    const renderStation = (title, kind) => (
        <span className="adm-station adm-assist-station">
            <span className={`adm-station-dot adm-station-dot--${kind}`} />
            {stationTitleIntoUkrainian(title)}
        </span>
    );

    const columns = [
        {
            title: 'Місце',
            dataIndex: 'place_in_carriage',
            key: 'place',
            width: 90,
            align: 'center',
            render: (val) => <span className="adm-seat">{val}</span>,
        },
        {
            title: 'Пасажир',
            key: 'passenger',
            width: 300,
            render: (record) => {
                const info = record.passenger_trip_info;
                const fullName = `${info.passenger_surname || ''} ${info.passenger_name || ''}`.trim();
                const initials = getInitials(info);
                return (
                    <span className="adm-passenger">
                        <span className="adm-passenger-avatar">{initials || <UserOutlined />}</span>
                        {fullName
                            ? <span className="adm-passenger-name">{fullName}</span>
                            : <span className="adm-muted">Пасажир без імені</span>}
                    </span>
                );
            },
        },
        {
            title: !isArrivalMode ? 'Станція посадки' : 'Станція висадки',
            key: 'sub_station',
            render: (record) => !isArrivalMode
                ? renderStation(record.passenger_trip_info.trip_starting_station, 'board')
                : renderStation(record.passenger_trip_info.trip_ending_station, 'alight'),
        },
        {
            title: isArrivalMode ? 'Станція посадки' : 'Станція висадки',
            key: 'sub_station_opposite',
            render: (record) => isArrivalMode
                ? renderStation(record.passenger_trip_info.trip_starting_station, 'board')
                : renderStation(record.passenger_trip_info.trip_ending_station, 'alight'),
        },
        {
            title: 'Статус квитка',
            key: 'action',
            width: 220,
            align: 'right',
            render: (record) => {
                const BookingStatus = record.passenger_trip_info.ticket_status;
                const isActive = BookingStatus === "Booked_And_Active";
                if (isActive) {
                    return (
                        <Tooltip title="Квиток активний — підтвердити посадку пасажира">
                            <Button
                                type="primary"
                                size="small"
                                className="adm-validate-btn"
                                icon={<CheckCircleOutlined />}
                                onClick={() => onVerifyTicket(record.passenger_trip_info.full_ticket_id)}
                            >
                                Валідувати
                            </Button>
                        </Tooltip>
                    );
                }
                return (
                    <span className={`adm-chip ${TICKET_STATUS_CHIP[BookingStatus] || ''}`}>
                        {TICKET_STATUS_ICON[BookingStatus] || <CheckCircleOutlined />}
                        {toSentenceCase(changeTicketBookingServerStatusIntoUkrainian(BookingStatus)) || BookingStatus}
                    </span>
                );
            }
        }
    ];

    const renderCollapseContent = () => {
        if (!currentGroups || currentGroups.length === 0) {
            return (
                <Empty
                    className="adm-assist-empty"
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description="У цьому вагоні поки немає пасажирів"
                />
            );
        }

        return (
            <Collapse accordion expandIconPosition="end" className={`adm-assist-groups adm-assist-groups--${modeKey}`}>
                {currentGroups.map((group, idx) => {
                    const mainTitle = isArrivalMode ? group.trip_ending_station_title : group.trip_starting_station_title;
                    const subGroups = isArrivalMode ? group.starting_station_groups : group.destination_groups;
                    const totalInGroup = subGroups.reduce((acc, sg) => acc + sg.passenger_trips_info.length, 0);

                    return (
                        <Panel
                            header={
                                <div className="adm-assist-group-head">
                                    <span className={`adm-assist-group-icon adm-assist-group-icon--${modeKey}`}>
                                        {isArrivalMode ? <LogoutOutlined /> : <LoginOutlined />}
                                    </span>
                                    <span className="adm-assist-group-text">
                                        <span className="adm-assist-group-title">{stationTitleIntoUkrainian(mainTitle)}</span>
                                        <span className="adm-assist-group-caption">
                                            {isArrivalMode ? 'Станція висадки пасажирів' : 'Станція посадки пасажирів'}
                                        </span>
                                    </span>
                                    <span className={`adm-assist-group-count adm-assist-group-count--${modeKey}`}>
                                        <UserOutlined /> {totalInGroup}
                                    </span>
                                </div>
                            }
                            key={idx}
                        >
                            {subGroups.map((sub, sIdx) => (
                                <div key={sIdx} className={`adm-assist-sub adm-assist-sub--${modeKey}`}>
                                    <div className="adm-assist-sub-head">
                                        <span className="adm-assist-sub-label">
                                            {isArrivalMode ? 'Станція посадки' : 'Станція висадки'}
                                        </span>
                                        <span className={`adm-chip adm-chip--${oppositeModeKey === 'board' ? 'green' : 'orange'}`}>
                                            <EnvironmentOutlined />
                                            {stationTitleIntoUkrainian(isArrivalMode ? sub.trip_starting_station_title : sub.trip_ending_station_title)}
                                        </span>
                                        <span className="adm-assist-sub-line" />
                                        <span className="adm-count">{sub.passenger_trips_info.length}</span>
                                    </div>

                                    <Table
                                        className="adm-assist-table"
                                        dataSource={sub.passenger_trips_info}
                                        columns={columns}
                                        pagination={false}
                                        size="middle"
                                        scroll={{ x: 820 }}
                                        rowKey={(r) => `${r.place_in_carriage}-${r.passenger_trip_info.user_id}`}
                                    />
                                </div>
                            ))}
                        </Panel>
                    );
                })}
            </Collapse>
        );
    };

    return (
        <div className="adm-assist-body">
            {/* Відомості про вагон */}
            <Card className="adm-page-card">
                <div className="adm-section-head">
                    <div>
                        <h2 className="adm-section-title">
                            Вагон <span className="adm-carriage-number">{passenger_carriage_bookings_info.carriage_position_in_squad}</span>
                        </h2>
                        <p className="adm-section-subtitle">Загальні відомості вагона рейсу <span className="adm-code">{trainRaceId}</span></p>
                    </div>
                    {passenger_carriage_bookings_info.passenger_carriage_id && (
                        <span className="adm-code">ID {passenger_carriage_bookings_info.passenger_carriage_id}</span>
                    )}
                </div>

                <div className="adm-race-summary adm-race-summary--4">
                    <div className="adm-race-fact">
                        <span className="adm-race-fact-label">Тип вагона</span>
                        <span className="adm-race-fact-value">{changeCarriageTypeIntoUkrainian(passenger_carriage_bookings_info.carriage_type)}</span>
                    </div>
                    <div className="adm-race-fact">
                        <span className="adm-race-fact-label">Клас якості</span>
                        <span className="adm-race-fact-value">
                            {passenger_carriage_bookings_info.carriage_quality_class
                                ? <span className={`adm-class-badge adm-class-badge--${passenger_carriage_bookings_info.carriage_quality_class}`}>{passenger_carriage_bookings_info.carriage_quality_class}</span>
                                : 'Стандарт'}
                        </span>
                    </div>
                    <div className="adm-race-fact">
                        <span className="adm-race-fact-label">Позиція у складі</span>
                        <span className="adm-race-fact-value">№ {passenger_carriage_bookings_info.carriage_position_in_squad}</span>
                    </div>
                    <div className="adm-race-fact">
                        <span className="adm-race-fact-label">Продано квитків</span>
                        <span className="adm-race-fact-value">{soldTicketsCount}</span>
                        {typeof totalPlaces === 'number' && (
                            <span className="adm-race-fact-note">на {placesWithTickets.length} з {totalPlaces} місць</span>
                        )}
                    </div>
                </div>
            </Card>

            {/* Посадка / висадка */}
            <Card className="adm-page-card">
                <Tabs
                    className="adm-race-tabs"
                    activeKey={isArrivalMode ? 'arrival' : 'departure'}
                    onChange={(key) => onModeChange(key === 'arrival')}
                    size="large"
                    items={[
                        {
                            key: 'departure',
                            label: <span><LoginOutlined /> Посадка пасажирів</span>,
                            children: renderCollapseContent(),
                        },
                        {
                            key: 'arrival',
                            label: <span><LogoutOutlined /> Висадка пасажирів</span>,
                            children: renderCollapseContent(),
                        },
                    ]}
                />
            </Card>
        </div>
    );
};

export default CarriageAssistantGroupedTicketsPanel;