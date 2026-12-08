import React, { useEffect, useReducer, useState } from "react";
import {useNavigate} from "react-router-dom";
import {
    initialPotentialTicketCartState,
    potentialTicketCartReducer
} from "../../../../../SystemUtils/UserTicketCart/UserPotentialTicketCartSystem.js";
import { Button, message, Progress, Spin } from 'antd';
import {
    CheckCircleFilled,
    ClockCircleFilled,
    CloseCircleFilled,
    UserOutlined,
    RightOutlined,
    CreditCardOutlined,
    SignatureOutlined,
    SearchOutlined,
    MailOutlined,
    ShoppingOutlined,
    LeftOutlined,
    CheckOutlined,
    LockOutlined
} from '@ant-design/icons';
import "./TicketBookingCompletionResultPage.css";
import {
    stationTitleIntoUkrainian
} from "../../../../../SystemUtils/InterpreterMethodsAndDictionaries/StationsDictionary.js";
import changeTrainRouteIdIntoUkrainian, {
    getTrainRouteIdFromTrainRaceId
} from "../../../../../SystemUtils/InterpreterMethodsAndDictionaries/TrainRoutesDictionary.js";
import {
    changeCarriageTypeIntoUkrainian
} from "../../../../../SystemUtils/InterpreterMethodsAndDictionaries/CarriagesDictionaries.js";
import dayjs from 'dayjs';
import {
    ticketBookingProcessingService
} from "../../../../../SystemUtils/UserTicketCart/TicketManagementService/TicketBookingProcessingService.js";
import {TicketTimer} from "../../../../../SystemUtils/UserTicketCart/TicketTimer/TicketTimer.jsx";

const getClassTagStyle = (qualityClass) => {
    const classLetter = qualityClass?.toUpperCase();
    const colors = {
        'A': { text: '#cf1322', bg: '#fff1f0', border: '#ffa39e' }, // Червоний
        'B': { text: '#389e0d', bg: '#f6ffed', border: '#b7eb8f' }, // Зелений
        'C': { text: '#096dd9', bg: '#e6f7ff', border: '#91d5ff' }, // Синій
        'S': { text: '#531dab', bg: '#f9f0ff', border: '#d3adf7' }, // Фіолетовий
    };
    const style = colors[classLetter] || { text: '#595959', bg: '#fafafa', border: '#d9d9d9' };
    return {
        color: style.text,
        backgroundColor: style.bg,
        borderColor: style.border,
        borderWidth: '1px',
        borderStyle: 'solid'
    };
};

// Етапи оформлення: відсоток прогресу, на якому етап вважається пройденим
const BOOKING_STAGES = [
    { percent: 20, label: "Перевірка", icon: <SearchOutlined /> },
    { percent: 40, label: "Квитки", icon: <SignatureOutlined /> },
    { percent: 60, label: "Банк", icon: <CreditCardOutlined /> },
    { percent: 80, label: "Пошта", icon: <MailOutlined /> },
    { percent: 100, label: "Готово", icon: <CheckOutlined /> },
];

// Маленький поїзд посередині лінії маршруту
function TrainGlyph()
{
    return (
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
            <path d="M12 2c-4 0-7 .5-7 4v9.5A3.5 3.5 0 0 0 8.5 19L7 20.5v.5h2.2l2-2h1.6l2 2H17v-.5L15.5 19a3.5 3.5 0 0 0 3.5-3.5V6c0-3.5-3-4-7-4Zm-4.5 14a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm3.5-6H7V6h4v4Zm2 0V6h4v4h-4Zm3.5 6a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z"/>
        </svg>
    );
}

//January
function TicketBookingCompletionResultPage() {
    const [potentialTicketCartState, potentialTicketCartDispatch] = useReducer(potentialTicketCartReducer, initialPotentialTicketCartState);
    const [bookingProgress, setBookingProgress] = useState(0);
    const [steps, setSteps] = useState([])
    const [running, setRunning] = useState(false)
    const [currentIndex, setCurrentIndex] = useState(0);
    const [bookingStatus, setBookingStatus] = useState([]);
    const [statusLabel, setStatusLabel] = useState(<>
        Очікуємо на Ваше
        <br />
        підтвердження...
    </>);
    const [messageApi, contextHolder] = message.useMessage();
    const navigate = useNavigate();
    useEffect(() => {
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = 'auto';
        };
    }, []);

    useEffect(() => {
        const onlyReservedTickets =
            ticketBookingProcessingService.GET_ONLY_RESERVED_TICKETS_FOR_BOOKING_COMPLETION_ON_SERVER(potentialTicketCartDispatch);
        setSteps(onlyReservedTickets);
        setBookingStatus(onlyReservedTickets?.map(() => "pending"));
    }, []);
    useEffect(() => {
        ticketBookingProcessingService.SAVE_POTENTIAL_TICKET_CART_TO_STORAGE(potentialTicketCartState);
    }, [potentialTicketCartState.potentialTicketsList]);

    useEffect(() => {
        const handleBeforeUnload = (e) => {
            if (running) {
                e.preventDefault();
                e.returnValue = "Бронювання ще триває. Якщо ви закриєте сторінку, дані в кошику можуть не оновитися!";
            }
        };
        window.addEventListener("beforeunload", handleBeforeUnload);
        return () => window.removeEventListener("beforeunload", handleBeforeUnload);
    }, [running]);

    const startBooking = async () => {
        setRunning(true);
        setBookingStatus(steps.map(() => "processing"));
        setStatusLabel(<>
            Перевіряємо доступність
            <br />
            місць...
        </>);
        setBookingProgress(20);
        await new Promise(r => setTimeout(r, 1500));
        setStatusLabel("Оформлюємо квитки на Вас...");
        setBookingProgress(40);
        try {
            const ticketBookingCompletionTransactionResult = await
                ticketBookingProcessingService.COMPLETE_MULTIPLE_TICKET_BOOKING_PURCHASE_TRANSACTION_ON_SERVER(steps);
            if (ticketBookingCompletionTransactionResult.ok) {
                setBookingProgress(60);
                setStatusLabel("Встановлюємо зв'язок з банком...");
                await new Promise(r => setTimeout(r, 1200));
                setBookingProgress(80);
                setStatusLabel("Надсилаємо на пошту...");
                localStorage.removeItem("potentialTicketsCart");
                window.dispatchEvent(new Event('cartUpdated'));
                await new Promise(r => setTimeout(r, 1600));
                setStatusLabel(
                    <>
                    Оформлено успішно!
                    <br />
                    Бажаємо Вам гарної поїздки!
                </>);
                setBookingStatus(steps.map(() => "finish"));
                setBookingProgress(100);
                messageApi.success("Всі квитки успішно оформлено! Електронні квитки надіслано на пошту.");
                setTimeout(() => {
                    ticketBookingProcessingService.CLEAR_POTENTIAL_TICKET_CART(potentialTicketCartDispatch);
                }, 1500);
            } else {
                const errorData = await ticketBookingCompletionTransactionResult.json().catch(() => ({}));
                const errorMsg = errorData.message || "Транзакція не вдалася. Перевірте статус бронювань(можливо, термін резервації одного з квитків закінчився)";
                setBookingStatus(steps.map(() => "error"));
                setBookingProgress(0);
                messageApi.error(errorMsg);
            }
        } catch (e) {
            setBookingStatus(steps.map(() => "error"));
            messageApi.error("Помилка з'єднання із сервером");
        } finally {
            setRunning(false);
        }
    };

    const isDone = bookingProgress === 100;

    // Етапи оформлення під колом прогресу (лише відображення поточного bookingProgress)
    const stageItems = BOOKING_STAGES.map(stage => ({
        ...stage,
        state: bookingProgress >= stage.percent ? "done" : (running && bookingProgress === stage.percent - 20) ? "active" : "idle"
    }));

    return (
        <div className={`tbr-page ${isDone ? "tbr-page-done" : ""}`}>
            {contextHolder}
            <section className="tbr-hero">
                <div className="tbr-hero-inner">
                    <h1 className="tbr-hero-title">{isDone ? "Готово!" : "Оформлення"}</h1>
                    <span className="tbr-hero-eyebrow">{isDone ? "Квитки оформлено" : "Крок 3 з 3 · Оплата"}</span>
                    <p className="tbr-hero-subtitle">
                        {isDone ? "Квитки збережено у вашому кабінеті і надіслано на електронну пошту" : "Уважно перевірте дані ваших квитків перед оплатою"}
                    </p>
                </div>
            </section>

            <div className="tbr-content">
                <aside className="tbr-summary">
                    <div className={`tbr-progress ${running ? "tbr-progress-running" : ""} ${isDone ? "tbr-progress-done" : ""}`}>
                        <Progress
                            type="circle"
                            percent={bookingProgress}
                            strokeColor={{ '0%': '#0052cc', '100%': '#52c41a' }}
                            trailColor="#edf1f7"
                            strokeWidth={6}
                            width={210}
                            format={(percent) => {
                                const getIcon = () => {
                                    if (percent === 100) return <CheckCircleFilled />;
                                    if (percent >= 80) return <MailOutlined />;
                                    if (percent >= 60)  return <CreditCardOutlined />;
                                    if (percent >= 40) return <SignatureOutlined />;
                                    if (percent >= 20) return <SearchOutlined />;
                                    if (running) return <SearchOutlined />;
                                    return <ClockCircleFilled />;
                                };
                                const iconTone = percent === 100 ? "done" : (percent > 0 || running) ? "active" : "idle";
                                return (
                                    <div className={`tbr-progress-inner ${running ? 'pulsing' : ''}`}>
                                        <span key={percent} className={`tbr-progress-icon tbr-progress-icon-${iconTone}`}>
                                            {getIcon()}
                                        </span>
                                        <div className="tbr-progress-label">
                                            {statusLabel}
                                        </div>
                                    </div>
                                );
                            }}
                        />
                    </div>

                    <ol className="tbr-stages">
                        {stageItems.map(stage => (
                            <li key={stage.percent} className={`tbr-stage tbr-stage-${stage.state}`}>
                                <span className="tbr-stage-dot">{stage.icon}</span>
                                <span className="tbr-stage-label">{stage.label}</span>
                            </li>
                        ))}
                    </ol>

                    <div className="tbr-summary-bottom">
                        {isDone ? (
                            <div className="tbr-paid fade-in">
                                <span className="tbr-paid-icon"><CheckOutlined /></span>
                                <div>
                                    <div className="tbr-paid-title">Оплачено успішно</div>
                                    <div className="tbr-paid-sum">{steps.length} {steps.length === 1 ? "квиток" : "квитки"} оформлено</div>
                                </div>
                            </div>
                        ) : (
                            <div className="tbr-total">
                                <span className="tbr-total-label">До сплати</span>
                                <span className="tbr-total-value">{potentialTicketCartState.totalSum} <small>₴</small></span>
                            </div>
                        )}

                        {isDone ? (
                            <Button
                                type="primary"
                                size="large"
                                onClick={() => navigate('/user-ticket-bookings/active')}
                                className="tbr-pay-btn tbr-success-btn fade-in"
                                icon={<RightOutlined />}
                            >
                                До моїх квитків
                            </Button>
                        ) : (
                            <Button
                                type="primary"
                                size="large"
                                onClick={startBooking}
                                disabled={running || steps.length === 0}
                                className="tbr-pay-btn"
                                icon={running ? <Spin size="small" /> : <CreditCardOutlined />}
                            >
                                {running ? "Обробка..." : "Оплатити замовлення"}
                            </Button>
                        )}
                        {!isDone && (
                            <div className="tbr-secure"><LockOutlined /> Захищена оплата · квитки надійдуть на пошту</div>
                        )}
                    </div>
                </aside>

                <section className="tbr-list">
                    <div className="tbr-list-head">
                        <h2 className="tbr-list-title">
                            Ваші квитки <span className="tbr-list-count">{steps.length}</span>
                        </h2>

                        {bookingProgress < 100 && (
                            <Button
                                className="tbr-edit-btn"
                                icon={<LeftOutlined />}
                                onClick={() => navigate("/ticket-booking")}
                                disabled={running}
                            >
                                Редагувати дані квитків
                            </Button>
                        )}
                    </div>
                    <div className="tbr-scroll">
                        {steps.length > 0 ? (
                        steps.map((ticket, idx) => {
                            const status = bookingStatus[idx];
                            const isProcessing = status === "processing";
                            const isFinish = status === "finish";
                            const isError = status === "error";

                            const ticket_status = ticket.ticket_status;
                            const isExpired = ticket_status === "EXPIRED";
                            const isFailed = status === "error" && !isExpired;

                            let badgeConfig = {
                                tone: 'pending',
                                text: 'Очікування підтвердження:',
                                icon: <ClockCircleFilled />
                            };

                            if (isFinish) {
                                badgeConfig = {
                                    tone: 'finish',
                                    text: 'Покупка успішна',
                                    icon: <CheckCircleFilled />
                                };
                            } else if (isExpired) {
                                badgeConfig = {
                                    tone: 'expired',
                                    text: 'Резервація прострочена',
                                    icon: <ClockCircleFilled />
                                };
                            } else if (isFailed) {
                                badgeConfig = {
                                    tone: 'failed',
                                    text: 'Резервація не вдалась',
                                    icon: <CloseCircleFilled />
                                };
                            }
                            const cardTone = isProcessing ? 'processing' : badgeConfig.tone;
                            const passengerName = ticket.passenger_trip_info?.passenger_name;
                            const passengerSurname = ticket.passenger_trip_info?.passenger_surname;
                            const initials = `${passengerName?.[0] ?? ""}${passengerSurname?.[0] ?? ""}`.toUpperCase();

                            return (
                                <div
                                    key={ticket.id}
                                    className={`tbr-ticket tbr-ticket-${cardTone}`}
                                    style={{ animationDelay: `${idx * 70}ms` }}
                                >
                                    <div className="tbr-ticket-head">
                                        <div className="tbr-passenger">
                                            <span className="tbr-avatar">{initials || <UserOutlined />}</span>
                                            <span className="tbr-passenger-name">
                                                {passengerName} {passengerSurname}
                                            </span>
                                        </div>

                                        <div className={`tbr-badge tbr-badge-${badgeConfig.tone}`}>
                                            {badgeConfig.text && (
                                                <span className="tbr-badge-text">{badgeConfig.text}</span>
                                            )}
                                            {bookingProgress < 100 && status !== "error" && (
                                                <span className="tbr-badge-timer">
                                                    <TicketTimer
                                                        expirationTime={ticket.booking_expiration_time}
                                                        onExpire={() => {
                                                            potentialTicketCartDispatch({
                                                                type: "CHANGE_TICKET_STATUS_FOR_CART",
                                                                ticket: { ...ticket, ticket_status: "EXPIRED" }
                                                            });
                                                            setSteps(prevSteps => prevSteps.map(s =>
                                                                (s.full_ticket_id === ticket.full_ticket_id)
                                                                    ? { ...s, ticket_status: "EXPIRED" } : s
                                                            ));
                                                            setBookingStatus(prev => {
                                                                const next = [...prev];
                                                                next[idx] = "error";
                                                                return next;
                                                            });
                                                            messageApi.warning(`Час резервації місця ${ticket.place_in_carriage} вичерпано`);
                                                        }}
                                                    />
                                                </span>
                                            )}

                                            {bookingProgress < 100 && status !== "error" && (
                                                <span className="tbr-badge-divider" />
                                            )}

                                            <span className="tbr-badge-icon">
                                                {isProcessing ? <Spin size="small" /> : badgeConfig.icon}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="tbr-route">
                                        <div className="tbr-stop">
                                            <span className="tbr-time">
                                                {dayjs(ticket.trip_starting_station_departure_time).format('HH:mm')}
                                            </span>
                                            <span className="tbr-city">
                                                {stationTitleIntoUkrainian(ticket.trip_starting_station)}
                                            </span>
                                            <span className="tbr-date">
                                                {dayjs(ticket.trip_starting_station_departure_time).format('D MMMM')}
                                            </span>
                                        </div>

                                        <div className="tbr-route-visual">
                                            <span className="tbr-train-name">
                                                <span className="tbr-train-number">{changeTrainRouteIdIntoUkrainian(getTrainRouteIdFromTrainRaceId(ticket.train_race_id))}</span>
                                                {stationTitleIntoUkrainian(ticket.full_route_starting_station)} – {stationTitleIntoUkrainian(ticket.full_route_ending_station)}
                                            </span>
                                            <span className="tbr-route-line">
                                                <span className="tbr-route-train"><TrainGlyph /></span>
                                            </span>
                                        </div>

                                        <div className="tbr-stop tbr-stop-end">
                                            <span className="tbr-time">
                                                {dayjs(ticket.trip_ending_station_arrival_time).format('HH:mm')}
                                            </span>
                                            <span className="tbr-city">
                                                {stationTitleIntoUkrainian(ticket.trip_ending_station)}
                                            </span>
                                            <span className="tbr-date">
                                                {dayjs(ticket.trip_ending_station_arrival_time).format('D MMMM')}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="tbr-ticket-foot">
                                        <span className="tbr-chip">
                                            Вагон <b>{ticket.carriage_position_in_squad}</b>
                                        </span>
                                        <span className="tbr-chip">
                                            Місце <b>{ticket.place_in_carriage}</b>
                                        </span>
                                        <span className="tbr-chip">
                                            {changeCarriageTypeIntoUkrainian(ticket.carriage_type)}
                                        </span>
                                        <span className="tbr-chip tbr-chip-class" style={getClassTagStyle(ticket.carriage_quality_class)}>
                                            Клас {ticket.carriage_quality_class}
                                        </span>
                                        <span className="tbr-price">
                                            {ticket.price} <small>₴</small>
                                        </span>
                                    </div>
                                    {isError && <span className="tbr-ticket-veil" />}
                                </div>
                            );
                        })): (
                            <div className="tbr-empty">
                                <span className="tbr-empty-icon"><ShoppingOutlined /></span>
                                <div className="tbr-empty-title">Ваш кошик квитків порожній</div>
                                <div className="tbr-empty-text">
                                    Ймовірно, час тимчасової резервації квитків минув <br />
                                    або ви ще не додали квитки.
                                </div>
                                <Button
                                    type="primary"
                                    size="large"
                                    className="tbr-empty-btn"
                                    icon={<SearchOutlined />}
                                    onClick={() => navigate('/')}
                                >
                                    Повернутися до пошуку
                                </Button>
                            </div>
                            )}
                    </div>
                </section>
            </div>
        </div>
    );
}

export default TicketBookingCompletionResultPage;



// useEffect(() => {
//     try {
//         localStorage.setItem("potentialTicketsCart", JSON.stringify({
//             potentialTicketsList: potentialTicketCartState.potentialTicketsList
//         }));
//         window.dispatchEvent(new Event('cartUpdated'));
//     } catch (error) {
//         console.error(error);
//     }
// }, [potentialTicketCartState.potentialTicketsList]);

// const startBooking = async () => {
//     setRunning(true);
//     setBookingStatus(steps.map(() => "processing"));
//     setStatusLabel(<>
//         Перевіряємо доступність
//         <br />
//         місць...
//     </>);
//     setBookingProgress(20);
//     await new Promise(r => setTimeout(r, 1500));
//     setStatusLabel("Оформлюємо квитки на Вас...");
//     setBookingProgress(40);
//     const token = localStorage.getItem("token");
//
//     //НЕОБІХІДНО ВИРІШИТИ ПРОБЛЕМУ з passenger_trip_info, якщо перехід відбувається не централізованим методом
//     const ticket_completion_info_list = steps.map(ticket => ({
//         mediator_ticket_booking: {
//             id: ticket.id,
//             full_ticket_id: ticket.full_ticket_id,
//             user_id: ticket.user_id,
//             train_route_on_date_id: ticket.train_race_id,
//             passenger_carriage_id: ticket.passenger_carriage_id,
//             passenger_carriage_position_in_squad: ticket.carriage_position_in_squad,
//             place_in_carriage: ticket.place_in_carriage,
//             starting_station_title: ticket.trip_starting_station,
//             ending_station_title: ticket.trip_ending_station,
//             ticket_status: "Booking_In_Progress",
//             booking_initialization_time: ticket.booking_initialization_time,
//             booking_expiration_time: ticket.booking_expiration_time
//         },
//         passenger_info: {
//             passenger_name: ticket.passenger_trip_info.passenger_name,
//             passenger_surname: ticket.passenger_trip_info.passenger_surname
//         }
//     }));
//
//     const final_payload = {
//         ticket_completion_info_list: ticket_completion_info_list
//     };
//
//     try {
//         const response = await fetch(`${SERVER_URL}/Client-API/CompleteTicketBookingProcessing/Complete-Multiple-Ticket-Bookings-As-Transaction`, {
//             method: 'POST',
//             headers: {
//                 'Content-Type': 'application/json',
//                 'Authorization': `Bearer ${token}`
//             },
//             body: JSON.stringify(final_payload)
//         });
//
//         if (response.ok) {
//             setBookingProgress(60);
//             setStatusLabel("Встановлюємо зв'язок з банком...");
//             await new Promise(r => setTimeout(r, 1200));
//             setBookingProgress(80);
//             setStatusLabel("Надсилаємо на пошту...");
//             localStorage.removeItem("potentialTicketsCart");
//             window.dispatchEvent(new Event('cartUpdated'));
//             await new Promise(r => setTimeout(r, 1600));
//             setStatusLabel(
//                 <>
//                     Оформлено успішно!
//                     <br />
//                     Бажаємо Вам гарної поїздки!
//                 </>);
//             setBookingStatus(steps.map(() => "finish"));
//             setBookingProgress(100);
//             messageApi.success("Всі квитки успішно оформлено! Електронні квитки надіслано на пошту.");
//
//             // Очищення кошика після успіху
//             setTimeout(() => {
//                 potentialTicketCartDispatch({ type: "CLEAR_CART" });
//                 // Можна додати редирект на сторінку "Мої квитки"
//             }, 1500);
//         } else {
//             // Помилка транзакції: отримуємо текст помилки від сервера
//             const errorData = await response.json().catch(() => ({}));
//             const errorMsg = errorData.message || "Транзакція не вдалася. Перевірте статус бронювань(можливо, термін резервації одного з квитків закінчився)";
//
//             setBookingStatus(steps.map(() => "error"));
//             setBookingProgress(0);
//             messageApi.error(errorMsg);
//         }
//     } catch (e) {
//         setBookingStatus(steps.map(() => "error"));
//         messageApi.error("Помилка з'єднання із сервером");
//     } finally {
//         setRunning(false);
//     }
// };