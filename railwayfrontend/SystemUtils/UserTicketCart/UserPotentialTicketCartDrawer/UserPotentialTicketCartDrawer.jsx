import {Button, Drawer, Typography, Tooltip, Badge} from "antd";
import {ShoppingCartOutlined, InfoCircleOutlined, ArrowRightOutlined, CloseOutlined, DownOutlined, UpOutlined} from "@ant-design/icons";
import React, {useEffect, useRef, useState} from "react";
import {stationTitleIntoUkrainian} from "../../InterpreterMethodsAndDictionaries/StationsDictionary.js";
import changeTrainRouteIdIntoUkrainian, {getTrainRouteIdFromTrainRaceId} from "../../InterpreterMethodsAndDictionaries/TrainRoutesDictionary.js";
import {changeCarriageTypeIntoUkrainian} from "../../InterpreterMethodsAndDictionaries/CarriagesDictionaries.js";
import "./UserPotentialTicketCartDrawer.css";
import {formatDM_HM} from "../../InterpreterMethodsAndDictionaries/TimeFormaters.js";
import {useNavigate, useLocation} from "react-router-dom";
import {
    changeTicketBookingCartStatusIntoUkrainian
} from "../../InterpreterMethodsAndDictionaries/TicketBookingStatusDictionary.js";
import {
    markTicketAsExpired,
} from "../UserPotentialTicketCartSystem.js";
import LoginRequiredModal from "../../LoginRequiredModal/LoginRequiredModal.jsx";
import {TicketTimer} from "../TicketTimer/TicketTimer.jsx";
import {ticketBookingProcessingService, maxTicketsInCart} from "../TicketManagementService/TicketBookingProcessingService.js";
import {userAuthenticationService} from "../../UserAuthenticationService/UserAuthenticationService.js";

const { Text } = Typography;

// Статус квитка в кошику → модифікатор кольору картки (лише для відображення)
const STATUS_MODIFIERS = {
    SELECTED_YET_NOT_RESERVED: "selected",
    RESERVED: "reserved",
    BOOKING_FAILED: "failed",
    EXPIRED: "expired",
};
function UserPotentialTicketCartDrawer({cartState, removePotentialTicketFromCart, dispatch})
{
    const navigate = useNavigate();
    const location = useLocation();
    const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
    const handleCheckoutAttempt = async () => {
        const currentUser = userAuthenticationService.getCurrentUser();
        if (!currentUser) {
            setIsLoginModalOpen(true);
        } else {
            await ticketBookingProcessingService.INITIALIZE_TICKET_BOOKING_PROCESS(dispatch);
            navigate("/ticket-booking");
        }
    };
    const handleLoginRedirect = () => {
        setIsLoginModalOpen(false);
        navigate('/login',{ state: { from: location } });
    };
    const goToTrainTripBooking = (train_race_id, starting_station, ending_station) => {
        const targetPath = `/${train_race_id}/${starting_station}/${ending_station}/carriages`;
        if(location.pathname === targetPath)
        {
            return;
        }
        navigate(targetPath);
    }
    const tickets = cartState.potentialTicketsList;

    // Згортання шторки в компактну плашку внизу (лише стан інтерфейсу).
    // Коли в кошик додають новий квиток — шторка розгортається сама.
    const [isCollapsed, setIsCollapsed] = useState(false);
    const previousTicketsCount = useRef(tickets.length);
    useEffect(() => {
        if (tickets.length > previousTicketsCount.current) {
            setIsCollapsed(false);
        }
        previousTicketsCount.current = tickets.length;
    }, [tickets.length]);

    return (
        <>
            <Drawer
                open={cartState.potentialTicketsList.length > 0 && !isCollapsed}
                onClose={() => setIsCollapsed(true)}
                placement="bottom"
                mask={false}
                height="218px"
                maskClosable={false}
                closable={true}
                closeIcon={
                    <Tooltip title="Згорнути кошик" placement="topLeft">
                        <DownOutlined />
                    </Tooltip>
                }
                rootClassName="ucd-drawer"
                title={
                    <div className="ucd-title">
                        <span className="ucd-title-icon">
                            <Badge count={cartState.potentialTicketsList.length} size="small" color="#1677ff">
                                <ShoppingCartOutlined />
                            </Badge>
                        </span>
                        <span className="ucd-title-text">Кошик квитків</span>
                        <span className="ucd-title-count">{cartState.potentialTicketsList.length}/{maxTicketsInCart}</span>
                        <span className="ucd-capacity" aria-hidden="true">
                            {Array.from({ length: maxTicketsInCart }, (_, i) => (
                                <span key={i} className={i < cartState.potentialTicketsList.length ? "ucd-capacity-filled" : ""} />
                            ))}
                        </span>
                        <Tooltip title={`Обрані місця для одного замовлення (до ${maxTicketsInCart} в одному кошику)`}>
                            <InfoCircleOutlined className="ucd-title-info" />
                        </Tooltip>
                    </div>
                }
                styles={{
                    body: {
                        padding: "8px 12px 10px",
                        overflowY: "auto",
                    },
                    header: {
                        padding: "6px 14px",
                        minHeight: "44px",
                    },
                }}
            >
                {tickets.length === 0 ? (
                    <Text type="secondary">Кошик порожній</Text>
                ) : (
                    <div className="ucd-layout">
                        <div className="ucd-tickets">
                            {tickets.map((potential_ticket, index) => (
                                <div
                                    key={`${potential_ticket.train_race_id}-${potential_ticket.carriage_position_in_squad}-${potential_ticket.place_in_carriage}-${potential_ticket.trip_starting_station}-${potential_ticket.trip_ending_station}-${index}`}
                                    className={`ucd-ticket ucd-status-${STATUS_MODIFIERS[potential_ticket.ticket_status] ?? "selected"}`}
                                >
                                    <div
                                        className="ucd-ticket-info"
                                        onClick = {() => goToTrainTripBooking(potential_ticket.train_race_id, potential_ticket.trip_starting_station, potential_ticket.trip_ending_station)}
                                    >
                                        <div className="ucd-ticket-top">
                                            <span className="ucd-train">
                                                <span className="ucd-train-number">{changeTrainRouteIdIntoUkrainian(getTrainRouteIdFromTrainRaceId(potential_ticket.train_race_id))}</span>
                                                {potential_ticket.train_route_quality_class && (
                                                    <span className={`ucd-train-class ucd-train-class-${String(potential_ticket.train_route_quality_class).toLowerCase()}`}>
                                                        {potential_ticket.train_route_quality_class}
                                                    </span>
                                                )}
                                            </span>
                                            <span className="ucd-chip">
                                                Вагон <b>{potential_ticket.carriage_position_in_squad}</b>
                                                <span className="ucd-chip-sep" aria-hidden="true" />
                                                <span className="ucd-chip-muted">{changeCarriageTypeIntoUkrainian(potential_ticket.carriage_type)}</span>
                                                <span className={`ucd-class ucd-class-${String(potential_ticket.carriage_quality_class).toLowerCase()}`}>{potential_ticket.carriage_quality_class}</span>
                                            </span>
                                            <span className="ucd-chip">
                                                Місце <b>{potential_ticket.place_in_carriage}</b>
                                            </span>
                                            <span className="ucd-status">
                                                {changeTicketBookingCartStatusIntoUkrainian(potential_ticket.ticket_status)}
                                                {potential_ticket.ticket_status === "RESERVED" && potential_ticket.booking_expiration_time && (
                                                    <TicketTimer
                                                        expirationTime={potential_ticket.booking_expiration_time}
                                                        onExpire={() => {
                                                            markTicketAsExpired(potential_ticket);
                                                            dispatch({
                                                                type: "CHANGE_TICKET_STATUS_FOR_CART",
                                                                ticket: { ...potential_ticket, ticket_status: "EXPIRED" }
                                                            });
                                                        }}
                                                    />
                                                )}
                                            </span>
                                        </div>
                                        <div className="ucd-route">
                                            <span className="ucd-station">{stationTitleIntoUkrainian(potential_ticket.trip_starting_station)}</span>
                                            <span className="ucd-time">{formatDM_HM(potential_ticket.trip_starting_station_departure_time)}</span>
                                            <ArrowRightOutlined className="ucd-arrow" />
                                            <span className="ucd-station">{stationTitleIntoUkrainian(potential_ticket.trip_ending_station)}</span>
                                            <span className="ucd-time">{formatDM_HM(potential_ticket.trip_ending_station_arrival_time)}</span>
                                        </div>
                                    </div>
                                    <div className="ucd-actions">
                                        <span className="ucd-price">
                                             {potential_ticket.price ?? 0} <small>₴</small>
                                        </span>
                                        <Button danger size="small" className="ucd-cancel-btn" icon={<CloseOutlined />} onClick={() => removePotentialTicketFromCart(potential_ticket)}>
                                            Скасувати
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>


                        <div className="ucd-summary">
                            <div className="ucd-total">
                                <span className="ucd-total-label">До сплати</span>
                                <span className="ucd-total-price">{cartState.totalSum} <small>₴</small></span>
                            </div>
                            <Button type="primary" block size="large" className="ucd-checkout-btn" icon={<ArrowRightOutlined />} iconPosition="end" onClick={()=> handleCheckoutAttempt()}>
                                Оформити
                            </Button>
                            <span className="ucd-limit">
                                Обмеження: максимум квитків у кошику — {maxTicketsInCart}.
                            </span>
                        </div>
                    </div>
                )}
            </Drawer>
            {tickets.length > 0 && isCollapsed && (
                <button
                    type="button"
                    className="ucd-collapsed"
                    onClick={() => setIsCollapsed(false)}
                    aria-label="Розгорнути кошик квитків"
                >
                    <span className="ucd-collapsed-icon">
                        <Badge count={tickets.length} size="small" color="#1677ff">
                            <ShoppingCartOutlined />
                        </Badge>
                    </span>
                    <span className="ucd-collapsed-text">Кошик квитків</span>
                    <span className="ucd-collapsed-count">{tickets.length}/{maxTicketsInCart}</span>
                    <span className="ucd-collapsed-sum">{cartState.totalSum} <small>₴</small></span>
                    <span className="ucd-collapsed-open">
                        Розгорнути <UpOutlined />
                    </span>
                </button>
            )}
            <LoginRequiredModal
                open={isLoginModalOpen}
                onCancel={() => setIsLoginModalOpen(false)}
                onLoginRedirect={handleLoginRedirect}
            />
        </>
    );
}
export default UserPotentialTicketCartDrawer;



// const INITIALIZE_TICKET_BOOKING_PROCESS = async () =>  {
//     const potentialTicketsCart = localStorage.getItem("potentialTicketsCart");
//     const token = localStorage.getItem('token');
//     let ticketBookings = JSON.parse(potentialTicketsCart)?.potentialTicketsList ?? [];
//     //console.log("BOOKINGS IN CART");
//     //console.log(ticketBookings);
//
//     //ДОДАНА ЕКСПЕРИМЕНТАЛЬНА ЧАСТИНА
//     ticketBookings = ticketBookings.filter(ticket => ticket.ticket_status !== "BOOKING_FAILED"
//         && ticket.ticket_status !== "EXPIRED");
//
//
//     const ticketBookingsDtoForFetch = [];
//     for(const ticket of ticketBookings)
//     {
//         //ДОДАНО для перевірки статусу
//
//         const ticketDto = {
//             train_route_on_date_id: ticket.train_race_id,
//             passenger_carriage_position_in_squad: ticket.carriage_position_in_squad,
//             starting_station_title: ticket.trip_starting_station,
//             ending_station_title: ticket.trip_ending_station,
//             place_in_carriage: ticket.place_in_carriage
//         };
//         if(ticket.ticket_status === "SELECTED_YET_NOT_RESERVED")
//         {
//             ticketBookingsDtoForFetch.push(ticketDto);
//         }
//     }
//     const response = await fetch(`${SERVER_URL}/Client-API/CompleteTicketBookingProcessing/Initialize-Multiple-Ticket-Bookings`, {
//         method: 'POST',
//         headers: {
//             'Content-Type': 'application/json',
//             'Authorization': `Bearer ${token}`
//         },
//         body: JSON.stringify(ticketBookingsDtoForFetch),
//     });
//     if(!response.ok)
//     {
//         throw new Error("Невірні облікові дані");
//     }
//     const ticketListReservationResult =  await response.json();
//
//
//     for(const ticket of ticketBookings)
//     {
//         if(ticket.ticket_status === "SELECTED_YET_NOT_RESERVED") {
//             console.log("FROM BACK");
//             console.log("IN LOCAL STORAGE");
//             console.log(ticketBookings);
//             const singleTicketBookingReservationResult = ticketListReservationResult.find(ticket_booking =>
//                 ticket_booking.train_route_on_date_id === ticket.train_race_id &&
//                 ticket_booking.passenger_carriage_position_in_squad === ticket.carriage_position_in_squad &&
//                 ticket_booking.starting_station_title === ticket.trip_starting_station &&
//                 ticket_booking.ending_station_title === ticket.trip_ending_station &&
//                 ticket_booking.place_in_carriage === ticket.place_in_carriage);
//             const ticketBookingReservationStatus = singleTicketBookingReservationResult?.ticket_status;
//             console.log(`STATUS: ${ticketBookingReservationStatus}`);
//             if (ticketBookingReservationStatus === "Booking_In_Progress") {
//                 ticket.ticket_status = "RESERVED";
//                 ticket.id = singleTicketBookingReservationResult.id;
//                 ticket.full_ticket_id = singleTicketBookingReservationResult.full_ticket_id;
//                 ticket.user_id = singleTicketBookingReservationResult.user_id;
//                 ticket.passenger_carriage_id = singleTicketBookingReservationResult.passenger_carriage_id;
//                 ticket.booking_initialization_time = singleTicketBookingReservationResult.booking_initialization_time;
//                 ticket.booking_expiration_time = singleTicketBookingReservationResult.booking_expiration_time;
//             } else {
//                 ticket.ticket_status = "BOOKING_FAILED";
//             }
//         }
//     }
//     console.log("TICKET BOOKINGS");
//     console.log(ticketBookings);
//     //potentialTicketCartDispatch({type: "CLEAR_CART"});
//     dispatch({type: "CLEAR_CART"});
//     for(const ticket of ticketBookings)
//     {
//         //potentialTicketCartDispatch({type: "ADD_TICKET", ticket: ticket});
//         dispatch({type: "ADD_TICKET", ticket: ticket});
//     }
//     localStorage.setItem("potentialTicketsCart", JSON.stringify({
//         potentialTicketsList: ticketBookings}));
//     window.dispatchEvent(new Event('cartUpdated'));
//     console.log("DATA");
//     navigate('/ticket-booking');
// }