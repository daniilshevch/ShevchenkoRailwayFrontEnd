import React from "react";
import {useNavigate} from "react-router-dom";
import { Form, Input, Button, Popconfirm, message } from "antd";
import {
    stationTitleIntoUkrainian
} from "../../../../../SystemUtils/InterpreterMethodsAndDictionaries/StationsDictionary.js";
import {
    changeCarriageTypeIntoUkrainian
} from "../../../../../SystemUtils/InterpreterMethodsAndDictionaries/CarriagesDictionaries.js";
import changeTrainRouteIdIntoUkrainian, {
    getTrainRouteIdFromTrainRaceId
} from "../../../../../SystemUtils/InterpreterMethodsAndDictionaries/TrainRoutesDictionary.js";
import {formatDM_HM} from "../../../../../SystemUtils/InterpreterMethodsAndDictionaries/TimeFormaters.js";
import "./SingleTicketBookingConfirmationInfoComponent.css";
import {
    LeftOutlined,
    CloseCircleFilled,
    ClockCircleOutlined,
    ArrowLeftOutlined,
    ArrowRightOutlined,
    UserOutlined,
    IdcardOutlined
} from "@ant-design/icons";
import {
    ticketBookingProcessingService
} from "../../../../../SystemUtils/UserTicketCart/TicketManagementService/TicketBookingProcessingService.js";

function UpperOrLower(number)
{
    if(number % 2 === 0)
    {
        return "верхнє";
    }
    else
    {
        return "нижнє";
    }

}

const QUALITY_CLASS_MODIFIERS = { S: "s", A: "a", B: "b", C: "c" };
const qualityModifier = (qualityClass) => QUALITY_CLASS_MODIFIERS[qualityClass] ?? "default";

// Шапка картки квитка: номер квитка і кнопки «До списку вагонів» / «Скасувати бронь»
function TicketCardHeader({ index, total, onBackToCarriages, onCancelReservation })
{
    return (
        <div className="tba-card-head">
            <span className="tba-card-title">
                Квиток <b>{index + 1}</b> із {total}
            </span>
            <div className="tba-card-actions">
                <Button className="tba-back-btn" icon={<LeftOutlined />} onClick={onBackToCarriages}>
                    До списку вагонів
                </Button>
                <Popconfirm
                    title="Скасувати бронь на цей квиток?"
                    okText="Так"
                    cancelText="Ні"
                    onConfirm={onCancelReservation}
                >
                    <Button danger className="tba-cancel-btn" icon={<CloseCircleFilled />}>
                        Скасувати бронь
                    </Button>
                </Popconfirm>
            </div>
        </div>
    );
}

// Інформація про поїздку: поїзд, маршрут, вагон, місце, ціна
function TicketTripDetails({ ticket })
{
    const trainClass = ticket.train_route_quality_class;
    const carriageClass = ticket.carriage_quality_class;
    return (
        <div className="tba-trip">
            <div className="tba-trip-head">
                <span className="tba-ribbon">
                    <span className="tba-ribbon-number">{changeTrainRouteIdIntoUkrainian(getTrainRouteIdFromTrainRaceId(ticket.train_race_id))}</span>
                    <span className={`tba-ribbon-class tba-class-${qualityModifier(trainClass)}`}>{trainClass}</span>
                </span>
                <span className="tba-full-route">
                    {stationTitleIntoUkrainian(ticket.full_route_starting_station)} → {stationTitleIntoUkrainian(ticket.full_route_ending_station)}
                </span>
            </div>

            <div className="tba-route">
                <div className="tba-stop">
                    <span className="tba-label">Відправлення</span>
                    <span className="tba-station">{stationTitleIntoUkrainian(ticket.trip_starting_station)}</span>
                    <span className="tba-time">{formatDM_HM(ticket.trip_starting_station_departure_time)}</span>
                </div>
                <ArrowRightOutlined className="tba-route-arrow" />
                <div className="tba-stop tba-stop-end">
                    <span className="tba-label">Прибуття</span>
                    <span className="tba-station">{stationTitleIntoUkrainian(ticket.trip_ending_station)}</span>
                    <span className="tba-time">{formatDM_HM(ticket.trip_ending_station_arrival_time)}</span>
                </div>
            </div>

            <div className="tba-facts">
                <div className="tba-fact">
                    <span className="tba-label">Вагон</span>
                    <span className="tba-fact-value">№{ticket.carriage_position_in_squad}</span>
                    <span className="tba-fact-note">
                        {changeCarriageTypeIntoUkrainian(ticket.carriage_type)},{" "}
                        <span className={`tba-class-text tba-class-${qualityModifier(carriageClass)}`}>{carriageClass}</span>
                    </span>
                </div>
                <div className="tba-fact">
                    <span className="tba-label">Місце у вагоні</span>
                    <span className="tba-fact-value">{ticket.place_in_carriage}</span>
                    <span className="tba-fact-note">{UpperOrLower(ticket.place_in_carriage)}</span>
                </div>
                <div className="tba-fact tba-fact-price">
                    <span className="tba-label">Ціна</span>
                    <span className="tba-fact-value">{ticket.price} грн</span>
                </div>
            </div>
        </div>
    );
}

// Панель із проблемою броні (час вийшов / місце зайняте) замість форми пасажира
function TicketProblemPanel({ tone, icon, title, text, onBack })
{
    return (
        <div className={`tba-problem tba-problem-${tone}`}>
            <span className="tba-problem-icon">{icon}</span>
            <div className="tba-problem-title">{title}</div>
            <div className="tba-problem-text">{text}</div>
            <Button className="tba-problem-btn" icon={<ArrowLeftOutlined />} onClick={onBack}>
                До списку вагонів
            </Button>
        </div>
    );
}

function SingleTicketBookingConfirmationInfoComponent({ticket, index, total, namePrefix, potentialTicketCartState, potentialTicketCartDispatch})
{
    const navigate = useNavigate();
    const [messageApi, contextHolder] = message.useMessage();
    const returnToTrainTripBooking = (train_race_id, starting_station, ending_station) => {
        navigate(`/${train_race_id}/${starting_station}/${ending_station}/carriages`);
    }
    const cancelTicketReservation = async () =>
    {
        try
        {
            await ticketBookingProcessingService.REMOVE_POTENTIAL_TICKET_FROM_CART_WITH_SERVER_TEMPORARY_RESERVATION_CANCELLATION(ticket, potentialTicketCartDispatch, messageApi);
        }
        catch(error)
        {
            console.error(error);
            messageApi.error("Не вдалося скасувати бронювання на сервері");
        }
    }

    if(!ticket)
    {
        return null;
    }

    const header = (
        <TicketCardHeader
            index={index}
            total={total}
            onBackToCarriages={() => {returnToTrainTripBooking(ticket.train_race_id, ticket.trip_starting_station, ticket.trip_ending_station)}}
            onCancelReservation={() => cancelTicketReservation(ticket)}
        />
    );

    if (ticket.ticket_status === "EXPIRED") {
        return (
            <>
                {contextHolder}
                <div className="tba-card tba-card-expired">
                    {header}
                    <div className="ticket-two-col">
                        <div className="ticket-two-col__left">
                            <TicketTripDetails ticket={ticket} />
                        </div>
                        <div className="ticket-two-col__right">
                            <TicketProblemPanel
                                tone="expired"
                                icon={<ClockCircleOutlined />}
                                title="Час резерву вийшов"
                                text="Тимчасова резервація квитка для Вашої покупки закінчилась. Поверніться до списку вагонів, видаліть місце з кошику та спробуйте повторно його забронювати. Або оберіть інші місця."
                                onBack={() => navigate(-1)}
                            />
                        </div>
                    </div>
                </div>
            </>
        )
    }
    if(ticket.ticket_status !== "RESERVED")
    {
        return (
            <>
                {contextHolder}
                <div className="tba-card tba-card-failed">
                    {header}
                    <div className="ticket-two-col">
                        <div className="ticket-two-col__left">
                            <TicketTripDetails ticket={ticket} />
                        </div>
                        <div className="ticket-two-col__right">
                            <TicketProblemPanel
                                tone="failed"
                                icon={<CloseCircleFilled />}
                                title="Місце вже зайняте"
                                text="Інший пасажир встиг забронювати місце раніше за Вас. Поверніться до списку вагонів, видаліть місце з кошику та спробуйте повторно його забронювати. Або оберіть інші місця."
                                onBack={() => navigate(-1)}
                            />
                        </div>
                    </div>
                </div>
            </>
        )
    }
    return (
        <>
            {contextHolder}
            <div className="tba-card">
                {header}
                <div className="ticket-two-col">
                    <div className="ticket-two-col__left">
                        <TicketTripDetails ticket={ticket} />
                    </div>
                    <div className="ticket-two-col__right">
                        <div className="tba-passenger">
                            <div className="tba-passenger-head">
                                <span className="tba-passenger-icon"><IdcardOutlined /></span>
                                <span>
                                    <span className="tba-passenger-title">Дані пасажира</span>
                                    <span className="tba-passenger-hint">Як у документі, що посвідчує особу</span>
                                </span>
                            </div>
                            <Form.Item
                                name={[...namePrefix, "firstName"]}
                                label="Ім'я пасажира"
                                rules={[
                                    { required: true, message: "Вкажіть ім'я" },
                                    { whitespace: true, message: "Ім'я не може бути порожнім" },
                                ]}
                            >
                                <Input allowClear prefix={<UserOutlined className="tba-input-icon" />} />
                            </Form.Item>

                            <Form.Item
                                name={[...namePrefix, "lastName"]}
                                label="Прізвище пасажира"
                                rules={[
                                    { required: true, message: "Вкажіть прізвище" },
                                    { whitespace: true, message: "Прізвище не може бути порожнім" },
                                ]}
                            >
                                <Input allowClear prefix={<UserOutlined className="tba-input-icon" />} />
                            </Form.Item>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
export default SingleTicketBookingConfirmationInfoComponent;


// async function cancelTicketReservation(ticket)
// {
//     const token = localStorage.getItem("token");
//     potentialTicketCartDispatch({type: "REMOVE_TICKET", ticket: ticket});
//     const ticket_info = {
//         id: ticket.id,
//         full_ticket_id: ticket.full_ticket_id,
//         user_id: ticket.user_id,
//         train_route_on_date_id: ticket.train_race_id,
//         passenger_carriage_position_in_squad: ticket.carriage_position_in_squad,
//         passenger_carriage_id: ticket.passenger_carriage_id,
//         starting_station_title: ticket.trip_starting_station,
//         ending_station_title: ticket.trip_ending_station,
//         place_in_carriage: ticket.place_in_carriage,
//         ticket_status: ticket.ticket_status === "RESERVED" ? "Booking_In_Progress" : null,
//         booking_initialization_time: ticket.booking_initialization_time,
//         booking_expiration_time: ticket.booking_expiration_time
//     };
//     const response = await fetch(`${SERVER_URL}/Client-API/CompleteTicketBookingProcessing/Cancel-Ticket-Booking-Reservation`, {
//         method: 'DELETE',
//         headers: {
//             'Content-Type': 'application/json',
//             'Authorization': `Bearer ${token}`
//         },
//         body: JSON.stringify(ticket_info)
//     });
//     if (!response.ok)
//     {
//         console.log(response);
//     }
// }