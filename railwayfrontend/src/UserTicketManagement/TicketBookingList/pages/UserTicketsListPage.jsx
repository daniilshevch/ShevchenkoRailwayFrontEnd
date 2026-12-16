import React, {useEffect, useMemo, useState, useCallback, useReducer} from "react";
import {useParams, useNavigate} from "react-router-dom";
import {Alert, Spin, Tabs, Button, message} from "antd";
import {
    ShoppingCartOutlined,
    HistoryOutlined,
    EnvironmentOutlined,
    LockOutlined,
    CalendarOutlined,
    CarryOutOutlined
} from "@ant-design/icons";
import TrainTripTicketsCard from "../components/TrainTripTicketsCard/TrainTripTicketsCard.jsx";
import "./UserTicketsListPage.css";
import {
    initialPotentialTicketCartState,
    potentialTicketCartReducer
} from "../../../../SystemUtils/UserTicketCart/UserPotentialTicketCartSystem.js";
import {
    CANCEL_TICKET_BOOKING_RESERVATION_BEFORE_PURCHASE
} from "../../../../SystemUtils/ServerConnectionConfiguration/Urls/TrainSearchUrls.js";
import UserPotentialTicketCartPanel
    from "../../../../SystemUtils/UserTicketCart/UserPonentialTicketCartPanel/UserPotentialTicketCartPanel.jsx";
import {
    ticketBookingProcessingService
} from "../../../../SystemUtils/UserTicketCart/TicketManagementService/TicketBookingProcessingService.js";
import {userTicketManagementService} from "../services/UserTicketManagementService.js";

function toDateKey(iso) {
    const d = new Date(iso);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

const emptyConfig = {
    "in-progress": {
        tone: "blue",
        description: (
            <>
                <div className="utl-empty-title">Ваш кошик порожній</div>
                <div className="utl-empty-text">Ви ще не обрали жодного квитка для бронювання. Виберіть рейс, щоб розпочати подорож.</div>
            </>
        ),
        icon: <ShoppingCartOutlined />,
        actionText: "Знайти поїзд"
    },
    "active": {
        tone: "green",
        description: (
            <>
                <div className="utl-empty-title">У Вас нема запланованих поїздок</div>
                <div className="utl-empty-text">Наразі Ви не купляли квитки для майбутніх поїздок. Всі Ваші завершені подорожі знаходяться в архіві.</div>
            </>
        ),
        icon: <EnvironmentOutlined />,
        actionText: "Планувати подорож"
    },
    "archived": {
        tone: "grey",
        description: (
            <>
                <div className="utl-empty-title">Ваш архів квитків порожній</div>
                <div className="utl-empty-text">Наразі у Вас немає завершених подорожей. Після завершення поїздок архівні квитки з'являться тут</div>
            </>
        ),
        icon: <HistoryOutlined />,
        actionText: "На головну"
    },
    "unauthorized": {
        tone: "red",
        description: (
            <>
                <div className="utl-empty-title">Ви не авторизовані</div>
                <div className="utl-empty-text">Будь ласка, увійдіть у свій акаунт, щоб переглянути квитки.</div>
            </>
        ),
        icon: <LockOutlined />,
        actionText: "Увійти",
        path: "/login"
    }
};
function formatDateUkr(isoOrKey) {
    const d = new Date(isoOrKey);
    if (Number.isNaN(d.valueOf()) && /^\d{4}-\d{2}-\d{2}$/.test(isoOrKey)) {
        return new Date(isoOrKey + "T00:00:00Z").toLocaleDateString("uk-UA", {
            day: "numeric",
            month: "long",
            year: "numeric",
        });
    }
    return d.toLocaleDateString("uk-UA", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
}

export default function UserTicketsListPage() {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [err, setErr] = useState(null);
    const {status} = useParams();
    const navigate = useNavigate();
    const [messageApi, contextHolder] = message.useMessage();

    const activeTab = status || "active";

    const [potentialTicketCartState, potentialTicketCartDispatch] = useReducer(potentialTicketCartReducer, initialPotentialTicketCartState);

    useEffect(() => {
        ticketBookingProcessingService.GET_POTENTIAL_TICKET_CART_FROM_STORAGE(potentialTicketCartDispatch);
        return ticketBookingProcessingService.SUBSCRIBE_TO_EXTERNAL_CART_CHANGES(potentialTicketCartDispatch);
    }, []);
    useEffect(() => {
        ticketBookingProcessingService.SAVE_POTENTIAL_TICKET_CART_TO_STORAGE(potentialTicketCartState);
    }, [potentialTicketCartState.potentialTicketsList]);

    const renderEmptyState = (tab) => {
        const config = emptyConfig[tab];
        return (
            <div className="utl-empty">
                <div className={`utl-empty-icon utl-empty-icon-${config.tone}`}>{config.icon}</div>
                {config.description}
                <Button
                    type="primary"
                    size="large"
                    className="utl-empty-action"
                    onClick={() => navigate(config.path || '/')}
                >
                    {config.actionText}
                </Button>
            </div>
        );
    };
    const fetchData = useCallback(async (isSilent = false) => {
        if (activeTab === "in-progress") {
            setLoading(false);
            setErr(null);
            return;
        }
        if (!isSilent) setLoading(true);
        setErr(null);
        try {
            const tickets = await userTicketManagementService.GET_GROUPED_USER_TICKETS_FROM_SERVER(activeTab);
            setData(tickets);
        } catch (e) {
            setErr(e);
        } finally {
            if (!isSilent) setLoading(false);
        }
    }, [activeTab]);


    useEffect(() => {
        fetchData();
    }, [fetchData, activeTab]);

    const handleTabChange = (key) => {
        navigate(`/user-ticket-bookings/${key}`);
    };

    const groupedByDate = useMemo(() => {
        const tripsWithTickets = (data || []).filter(
            t => Array.isArray(t.ticket_bookings_list) && t.ticket_bookings_list.length > 0
        );
        const map = new Map();
        for (const trip of tripsWithTickets) {
            const key = toDateKey(trip.departure_time);
            if (!map.has(key)) map.set(key, []);
            map.get(key).push(trip);
        }
        const sortedEntries = Array.from(map.entries());
        return sortedEntries.sort((a, b) => {
            const dateA = new Date(a[0]);
            const dateB = new Date(b[0]);
            return activeTab === "active" ? dateA - dateB : dateB - dateA;
        });
    }, [data, activeTab]);

    const removePotentialTicketFromCart = async (ticket) => {
        await ticketBookingProcessingService
            .REMOVE_POTENTIAL_TICKET_FROM_CART_WITH_SERVER_TEMPORARY_RESERVATION_CANCELLATION(ticket, potentialTicketCartDispatch, messageApi);
    }

    const renderTicketsContent = () => {
        if (loading) {
            return (
                <div className="utl-loading">
                    <Spin size="large"/>
                    <span>Завантаження...</span>
                </div>
            );
        }
        if(activeTab === "in-progress")
        {
            if (potentialTicketCartState.potentialTicketsList.length === 0) {
                return renderEmptyState("in-progress");
            }
            return <UserPotentialTicketCartPanel
                cartState={potentialTicketCartState}
                removePotentialTicketFromCart={removePotentialTicketFromCart}
                dispatch = {potentialTicketCartDispatch}
            ></UserPotentialTicketCartPanel>
        }

        if (err) {
            if (err.message.includes("401") ||
                err.message?.toLowerCase().includes("unauthorized")) {
                return renderEmptyState("unauthorized");
            }
            return <Alert className="utl-error" type="error" showIcon message="Помилка завантаження" description={err.message} />;
        }

        if (groupedByDate.length === 0) {
            return renderEmptyState(activeTab);
        }

        return groupedByDate.map(([dateKey, trips]) => (
            <section key={dateKey} className="utl-date-group">
                <h2 className="utl-date-title">
                    <span className="utl-date-icon"><CalendarOutlined /></span>
                    {formatDateUkr(dateKey)}
                    <span className="utl-date-count">
                        {trips.length} {trips.length === 1 ? "поїздка" : trips.length < 5 ? "поїздки" : "поїздок"}
                    </span>
                </h2>
                <div className="utl-trips">
                    {trips.map(trip => (
                        <TrainTripTicketsCard
                            key={trip.train_route_on_date_id}
                            train={trip}
                            onRefresh={() => fetchData(true)}
                        />
                    ))}
                </div>
            </section>
        ));
    };

    const cartTicketsCount = potentialTicketCartState.potentialTicketsList.length;
    return (
        <>
            {contextHolder}
            <div className="utl-page">
                <section className="utl-hero">
                    <div className="utl-hero-inner">
                        <span className="utl-hero-eyebrow">Особистий кабінет</span>
                        <h1 className="utl-hero-title">Мої квитки</h1>
                        <p className="utl-hero-subtitle">Поточні бронювання, заплановані поїздки та архів подорожей</p>
                        <Tabs
                            className="utl-tabs"
                            activeKey={activeTab}
                            onChange={handleTabChange}
                            items={[
                                {
                                    label: (
                                        <span className="utl-tab-label">
                                            <ShoppingCartOutlined /> В процесі бронювання
                                            {cartTicketsCount > 0 && <span className="utl-tab-count">{cartTicketsCount}</span>}
                                        </span>
                                    ),
                                    key: 'in-progress',
                                },
                                {
                                    label: <span className="utl-tab-label"><CarryOutOutlined /> Активні квитки</span>,
                                    key: 'active',
                                },
                                {
                                    label: <span className="utl-tab-label"><HistoryOutlined /> Архів поїздок</span>,
                                    key: 'archived',
                                },
                            ]}
                        />
                    </div>
                </section>
                <div className="utl-content">
                    {renderTicketsContent()}
                </div>
            </div>
        </>
    );
}


// useEffect(() => {
//     try
//     {
//         const potentialTicketsCart = localStorage.getItem("potentialTicketsCart");
//         if (potentialTicketsCart)
//         {
//             potentialTicketCartDispatch({type: "ALLOCATE_FROM_LOCAL_STORAGE", payload: JSON.parse(potentialTicketsCart)});
//         }
//     }
//     catch(error)
//     {
//         console.error(error);
//     }
// }, []);

// useEffect(() => {
//     try
//     {
//         localStorage.setItem("potentialTicketsCart", JSON.stringify({
//             potentialTicketsList: potentialTicketCartState.potentialTicketsList}));
//         window.dispatchEvent(new Event('cartUpdated'));
//     }
//     catch(error)
//     {
//         console.error(error);
//     }
// }, [potentialTicketCartState.potentialTicketsList]);

// const fetchData = useCallback(async (isSilent = false) => {
//     const token = localStorage.getItem("token");
//     if (!isSilent) setLoading(true);
//     setErr(null);
//     if (activeTab === "in-progress") {
//         setLoading(false);
//         setErr(null);
//         return;
//     }
//
//     const endpoint = activeTab === "active"
//         ? "get-grouped-active-tickets-for-current-user"
//         : "get-grouped-archieved-tickets-for-current-user";
//
//     try {
//         const res = await fetch(`${SERVER_URL}/${endpoint}`, {
//             method: "GET",
//             headers: {
//                 'Content-Type': 'application/json',
//                 'Authorization': `Bearer ${token}`
//             }
//         });
//         if (!res.ok) throw new Error(`HTTP ${res.status}`);
//         const json = await res.json();
//         setData(Array.isArray(json) ? json : []);
//     } catch (e) {
//         setErr(e);
//     } finally {
//         if (!isSilent) setLoading(false);
//     }
// }, [activeTab]);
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
//     const response = await fetch(CANCEL_TICKET_BOOKING_RESERVATION_BEFORE_PURCHASE, {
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
