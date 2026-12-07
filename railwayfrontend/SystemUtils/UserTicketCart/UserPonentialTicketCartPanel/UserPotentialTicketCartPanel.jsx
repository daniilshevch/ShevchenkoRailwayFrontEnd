import { Button, Typography, Tooltip, Badge, Alert } from "antd";
import { ShoppingCartOutlined, InfoCircleOutlined, ArrowRightOutlined, UndoOutlined, ClockCircleOutlined, CheckOutlined, CloseOutlined} from "@ant-design/icons";
import React, { useState } from "react";
import { stationTitleIntoUkrainian } from "../../InterpreterMethodsAndDictionaries/StationsDictionary.js";
import changeTrainRouteIdIntoUkrainian, { getTrainRouteIdFromTrainRaceId } from "../../InterpreterMethodsAndDictionaries/TrainRoutesDictionary.js";
import { changeCarriageTypeIntoUkrainian } from "../../InterpreterMethodsAndDictionaries/CarriagesDictionaries.js";
import "../UserPotentialTicketCartDrawer/UserPotentialTicketCartDrawer.css";
import "./UserPotentialTicketCartPanel.css";
import { formatDM_HM } from "../../InterpreterMethodsAndDictionaries//TimeFormaters.js";
import { useNavigate, useLocation } from "react-router-dom";
import { changeTicketBookingCartStatusIntoUkrainian } from "../../InterpreterMethodsAndDictionaries/TicketBookingStatusDictionary.js";
import {
    markTicketAsExpired,
} from "./../UserPotentialTicketCartSystem.js";
import LoginRequiredModal from "../../LoginRequiredModal/LoginRequiredModal.jsx";
import {TicketTimer} from "../TicketTimer/TicketTimer.jsx";
import {ticketBookingProcessingService, maxTicketsInCart} from "../TicketManagementService/TicketBookingProcessingService.js";
import {userAuthenticationService} from "../../UserAuthenticationService/UserAuthenticationService.js";

const { Text, Title } = Typography;

function UserPotentialTicketCartPanel({ cartState, removePotentialTicketFromCart, dispatch }) {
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
    const returnToTrainTripBooking = (train_race_id, starting_station, ending_station) => {
        navigate(`/${train_race_id}/${starting_station}/${ending_station}/carriages`);
    }

    const handleLoginRedirect = () => {
        setIsLoginModalOpen(false);
        navigate('/login', { state: { from: location } });
    };

    const tickets = cartState.potentialTicketsList;
    return (
        <div className="cart-panel-inline ucp-panel">
            <div className="ucp-header">
                <span className="ucp-header-icon">
                    <Badge count={tickets.length} color="#0052cc" size="small">
                        <ShoppingCartOutlined />
                    </Badge>
                </span>
                <Title level={4} className="ucp-header-title">Ваше поточне бронювання</Title>
                <Tooltip title="Квитки зберігаються тут до завершення оплати або закінчення часу резерву">
                    <InfoCircleOutlined className="ucp-header-info" />
                </Tooltip>
            </div>

            {tickets.length === 0 ? (
                <div className="ucp-empty">
                    <Alert message="Кошик порожній. Оберіть місця в поїздах, щоб розпочати бронювання." type="info" showIcon />
                </div>
            ) : (
                <div className="ucp-layout">
                    <div className="ucp-tickets">
                        {tickets.map((potential_ticket, index) => {
                            const isExpired = potential_ticket.ticket_status === "EXPIRED";
                            const isReserved = potential_ticket.ticket_status === "RESERVED";
                            const isFailed = potential_ticket.ticket_status === "BOOKING_FAILED";
                            let statusClass = "status-pending";
                            if (isReserved) statusClass = "status-reserved";
                            if (isFailed) statusClass = "status-failed";
                            if (isExpired) statusClass = "status-expired";
                            const trainClass = potential_ticket.train_route_quality_class;
                            const carriageClass = potential_ticket.carriage_quality_class;
                            return (
                            <div
                                key={index}
                                className={`ucp-ticket ucp-${statusClass}`}
                            >
                                <div className="ucp-ticket-top">
                                    <span className="ucp-status-icon">
                                        {isExpired && <ClockCircleOutlined />}
                                        {isReserved && <CheckOutlined />}
                                        {isFailed && <CloseOutlined />}
                                        {potential_ticket.ticket_status === "SELECTED_YET_NOT_RESERVED" && "..."}
                                    </span>
                                    <span className="ucp-train">
                                        <span className="ucp-train-number">
                                            {changeTrainRouteIdIntoUkrainian(getTrainRouteIdFromTrainRaceId(potential_ticket.train_race_id))}
                                        </span>
                                        <span className={`ucp-train-class ucp-class-${String(trainClass).toLowerCase()}`}>{trainClass}</span>
                                    </span>
                                    <span className="ucp-price">{potential_ticket.price ?? 0} ₴</span>
                                </div>

                                <div className="ucp-route">
                                    <span className="ucp-stop">
                                        <span className="ucp-station">{stationTitleIntoUkrainian(potential_ticket.trip_starting_station)}</span>
                                        <span className="ucp-time">{formatDM_HM(potential_ticket.trip_starting_station_departure_time)}</span>
                                    </span>
                                    <ArrowRightOutlined className="ucp-arrow" />
                                    <span className="ucp-stop">
                                        <span className="ucp-station">{stationTitleIntoUkrainian(potential_ticket.trip_ending_station)}</span>
                                        <span className="ucp-time">{formatDM_HM(potential_ticket.trip_ending_station_arrival_time)}</span>
                                    </span>
                                </div>

                                <div className="ucp-chips">
                                    <span className="ucp-chip">
                                        Вагон <b>{potential_ticket.carriage_position_in_squad}</b>
                                        <span className="ucp-chip-muted">{changeCarriageTypeIntoUkrainian(potential_ticket.carriage_type)}</span>
                                        <span className={`ucp-chip-class ucp-class-${String(carriageClass).toLowerCase()}`}>{carriageClass}</span>
                                    </span>
                                    <span className="ucp-chip">Місце <b>{potential_ticket.place_in_carriage}</b></span>
                                </div>

                                <div className="ucp-ticket-bottom">
                                    <span className="ucp-status">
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
                                    <div className="ucp-actions">
                                        <Button
                                            size="small"
                                            className="ucp-back-btn"
                                            icon={<UndoOutlined />}
                                            onClick={() => returnToTrainTripBooking(
                                                potential_ticket.train_race_id,
                                                potential_ticket.trip_starting_station,
                                                potential_ticket.trip_ending_station
                                            )}
                                        >
                                            До броні
                                        </Button>
                                        <Button danger size="small" className="ucp-cancel-btn" onClick={() => removePotentialTicketFromCart(potential_ticket)}>
                                            Скасувати
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        )})}
                    </div>

                    <aside className="ucp-summary">
                        <div className="ucp-summary-label">Разом до сплати</div>
                        <div className="ucp-summary-total">{cartState.totalSum} ₴</div>
                        <div className="ucp-summary-meta">Квитків у кошику: <b>{tickets.length}</b></div>
                        <Button
                            type="primary"
                            size="large"
                            className="ucp-checkout-btn"
                            onClick={handleCheckoutAttempt}
                        >
                            Оформити замовлення <ArrowRightOutlined />
                        </Button>
                        <Text type="secondary" className="ucp-summary-limit">
                            Максимум квитків в одному замовленні: {maxTicketsInCart}
                        </Text>
                    </aside>
                </div>
            )}

            <LoginRequiredModal
                open={isLoginModalOpen}
                onCancel={() => setIsLoginModalOpen(false)}
                onLoginRedirect={handleLoginRedirect}
            />
        </div>
    );
}

export default UserPotentialTicketCartPanel;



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
//     const ticketBookingsDtoForFetch = [];
//     for(const ticket of ticketBookings)
//     {
//         const ticketDto = {
//             train_route_on_date_id: ticket.train_race_id,
//             passenger_carriage_position_in_squad: ticket.carriage_position_in_squad,
//             starting_station_title: ticket.trip_starting_station,
//             ending_station_title: ticket.trip_ending_station,
//             place_in_carriage: ticket.place_in_carriage
//         };
//         if(ticket.ticket_status === "SELECTED_YET_NOT_RESERVED") {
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