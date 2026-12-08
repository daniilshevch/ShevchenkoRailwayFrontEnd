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

// "31 грудня, 18:40" → { date: "31 грудня", time: "18:40" } — лише для відображення
function splitDateAndTime(value)
{
    const [date, time] = formatDM_HM(value).split(", ");
    return { date, time };
}

// Маленький поїзд посередині лінії маршруту
function TrainGlyph()
{
    return (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
            <path d="M12 2c-4 0-7 .5-7 4v9.5A3.5 3.5 0 0 0 8.5 19L7 20.5v.5h2.2l2-2h1.6l2 2H17v-.5L15.5 19a3.5 3.5 0 0 0 3.5-3.5V6c0-3.5-3-4-7-4Zm-4.5 14a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm3.5-6H7V6h4v4Zm2 0V6h4v4h-4Zm3.5 6a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z"/>
        </svg>
    );
}

// Декоративний «штрихкод» на корінці квитка: смуги різної ширини, залежать від номера місця
function TicketBarcode({ seed })
{
    const bars = Array.from({ length: 34 }, (_, i) => ((i * 7 + seed * 3) % 5 === 0 ? 3 : (i + seed) % 3 === 0 ? 2 : 1));
    return (
        <div className="tba-barcode" aria-hidden="true">
            {bars.map((width, i) => <span key={i} style={{ width }} />)}
        </div>
    );
}

// Квиток: основна частина (стрічка, маршрут, деталі, форма або проблема) і корінець праворуч
function TicketShell({ ticket, index, total, tone, stamp, children, onBackToCarriages, onCancelReservation })
{
    const trainClass = ticket.train_route_quality_class;
    const carriageClass = ticket.carriage_quality_class;
    const departure = splitDateAndTime(ticket.trip_starting_station_departure_time);
    const arrival = splitDateAndTime(ticket.trip_ending_station_arrival_time);

    return (
        <div className={`tba-ticket tba-ticket-${tone}`}>
            <div className="tba-ticket-main">
                <div className="tba-band">
                    <span className="tba-ribbon">
                        <span className="tba-ribbon-number">{changeTrainRouteIdIntoUkrainian(getTrainRouteIdFromTrainRaceId(ticket.train_race_id))}</span>
                        <span className={`tba-ribbon-class tba-class-${qualityModifier(trainClass)}`}>{trainClass}</span>
                    </span>
                    <span className="tba-full-route">
                        {stationTitleIntoUkrainian(ticket.full_route_starting_station)} → {stationTitleIntoUkrainian(ticket.full_route_ending_station)}
                    </span>
                    <span className="tba-band-count">Квиток {index + 1} із {total}</span>
                </div>

                <div className="tba-ticket-body">
                    <div className="tba-route">
                        <div className="tba-stop">
                            <span className="tba-label">Відправлення</span>
                            <span className="tba-time">{departure.time}</span>
                            <span className="tba-station">{stationTitleIntoUkrainian(ticket.trip_starting_station)}</span>
                            <span className="tba-date">{departure.date}</span>
                        </div>
                        <div className="tba-track">
                            <span className="tba-track-line" />
                            <span className="tba-track-train"><TrainGlyph /></span>
                            <span className="tba-track-line" />
                            {stamp && <span className="tba-stamp" aria-hidden="true">{stamp}</span>}
                        </div>
                        <div className="tba-stop tba-stop-end">
                            <span className="tba-label">Прибуття</span>
                            <span className="tba-time">{arrival.time}</span>
                            <span className="tba-station">{stationTitleIntoUkrainian(ticket.trip_ending_station)}</span>
                            <span className="tba-date">{arrival.date}</span>
                        </div>
                    </div>

                    <div className="tba-facts">
                        <div className="tba-fact">
                            <span className="tba-label">Тип вагона</span>
                            <span className="tba-fact-value">{changeCarriageTypeIntoUkrainian(ticket.carriage_type)}</span>
                        </div>
                        <div className="tba-fact">
                            <span className="tba-label">Клас вагона</span>
                            <span className={`tba-class-chip tba-class-${qualityModifier(carriageClass)}`}>{carriageClass}</span>
                        </div>
                        <div className="tba-fact">
                            <span className="tba-label">Розташування</span>
                            <span className="tba-fact-value">{UpperOrLower(ticket.place_in_carriage)}</span>
                        </div>
                        <div className="tba-fact">
                            <span className="tba-label">Ціна</span>
                            <span className="tba-fact-value tba-fact-price">{ticket.price} грн</span>
                        </div>
                    </div>

                    {children}
                </div>
            </div>

            <div className="tba-stub">
                <div className="tba-stub-numbers">
                    <div>
                        <span className="tba-label">Вагон</span>
                        <span className="tba-stub-value">{ticket.carriage_position_in_squad}</span>
                    </div>
                    <div>
                        <span className="tba-label">Місце</span>
                        <span className="tba-stub-value">{ticket.place_in_carriage}</span>
                    </div>
                </div>
                <TicketBarcode seed={Number(ticket.place_in_carriage) || 1} />
                <div className="tba-stub-actions">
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
        </div>
    );
}

// Рядок із проблемою броні (час вийшов / місце зайняте) замість форми пасажира
function TicketProblem({ icon, title, text, onBack })
{
    return (
        <div className="tba-problem">
            <span className="tba-problem-icon">{icon}</span>
            <div className="tba-problem-body">
                <div className="tba-problem-title">{title}</div>
                <div className="tba-problem-text">{text}</div>
            </div>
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

    const shellProps = {
        ticket,
        index,
        total,
        onBackToCarriages: () => {returnToTrainTripBooking(ticket.train_race_id, ticket.trip_starting_station, ticket.trip_ending_station)},
        onCancelReservation: () => cancelTicketReservation(ticket)
    };

    if (ticket.ticket_status === "EXPIRED") {
        return (
            <>
                {contextHolder}
                <TicketShell {...shellProps} tone="expired" stamp="Прострочено">
                    <TicketProblem
                        icon={<ClockCircleOutlined />}
                        title="Час резерву вийшов"
                        text="Тимчасова резервація квитка для Вашої покупки закінчилась. Поверніться до списку вагонів, видаліть місце з кошику та спробуйте повторно його забронювати. Або оберіть інші місця."
                        onBack={() => navigate(-1)}
                    />
                </TicketShell>
            </>
        )
    }
    if(ticket.ticket_status !== "RESERVED")
    {
        return (
            <>
                {contextHolder}
                <TicketShell {...shellProps} tone="failed" stamp="Зайнято">
                    <TicketProblem
                        icon={<CloseCircleFilled />}
                        title="Місце вже зайняте"
                        text="Інший пасажир встиг забронювати місце раніше за Вас. Поверніться до списку вагонів, видаліть місце з кошику та спробуйте повторно його забронювати. Або оберіть інші місця."
                        onBack={() => navigate(-1)}
                    />
                </TicketShell>
            </>
        )
    }
    return (
        <>
            {contextHolder}
            <TicketShell {...shellProps} tone="reserved">
                <div className="tba-passenger">
                    <div className="tba-passenger-head">
                        <span className="tba-passenger-icon"><IdcardOutlined /></span>
                        <span className="tba-passenger-title">Дані пасажира</span>
                        <span className="tba-passenger-hint">як у документі, що посвідчує особу</span>
                    </div>
                    <div className="tba-passenger-fields">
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
            </TicketShell>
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