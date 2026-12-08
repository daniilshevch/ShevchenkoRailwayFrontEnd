import React, {useState, useEffect, useMemo} from "react";
import { Dropdown, Button, Modal, message } from "antd";
import { FaTrain } from "react-icons/fa";
import "./SingleTicketBookingProfilePage.css";
import { changeCarriageTypeIntoUkrainian } from "../../../../../SystemUtils/InterpreterMethodsAndDictionaries/CarriagesDictionaries.js";
import { stationTitleIntoUkrainian } from "../../../../../SystemUtils/InterpreterMethodsAndDictionaries/StationsDictionary.js";
import changeTrainRouteIdIntoUkrainian
    from "../../../../../SystemUtils/InterpreterMethodsAndDictionaries/TrainRoutesDictionary.js";
import {
    UserOutlined,
    DownloadOutlined,
    RollbackOutlined,
    DownOutlined,
    ExclamationCircleOutlined,
} from "@ant-design/icons";
import {
    changeTicketBookingServerStatusIntoUkrainian
} from "../../../../../SystemUtils/InterpreterMethodsAndDictionaries/TicketBookingStatusDictionary.js";
import {userTicketManagementService} from "../../services/UserTicketManagementService.js";

// Модифікатори класів для оформлення (кольори класів вагонів ті самі, що були)
const QUALITY_CLASS_MODIFIERS = { S: "s", A: "a", B: "b", C: "c" };
const TICKET_STATUS_MODIFIERS = {
    Booking_In_Progress: "in-progress",
    Booked_And_Active: "active",
    Booked_And_Used: "used",
    Archieved: "archived",
    Returned: "returned",
};

export default function SingleTicketBookingProfilePage({ ticket, onRefresh, onReturnClose }) {
    const [isReturning, setIsReturning] = useState(false);
    const [modal, contextHolder] = Modal.useModal();
    const [messageApi, messageContextHolder] = message.useMessage();
    const [ticketStatus, setTicketStatus] = useState(ticket.ticket_status);
    if (!ticket) return null;
    useEffect(() => {
        setTicketStatus(ticket.ticket_status);
    }, [ticket]);


    const formatDate = (dateStr) => {
        return new Date(dateStr).toLocaleString("uk-UA", {
            day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'
        });
    }
    const handleDownloadPDF = async () => {
        try {
            await userTicketManagementService.DOWNLOAD_TICKET_PDF(ticket);
            messageApi.success("Квиток завантажено успішно");
        } catch (error) {
            console.error("Download error:", error);
            messageApi.error(error.message);
        }
    }

    const handleReturnTicket = async () => {
        try {
            await userTicketManagementService.RETURN_TICKET_AFTER_PURCHASE(ticket);
            setTicketStatus("Returned");
            messageApi.info("Квиток успішно повернуто");
            onRefresh();
            onReturnClose();
        } catch (error) {
            console.error("Return error:", error);
            messageApi.error(error.message);
        } finally {
            setIsReturning(false);
        }
    }
    const showReturnConfirm = () => {
        modal.confirm({
            title: 'Ви дійсно хочете повернути цей квиток?',
            icon: <ExclamationCircleOutlined style={{ color: 'red' }} />,
            content: 'Цю дію неможливо скасувати. Кошти будуть повернуті згідно з правилами Shevchenko Railway',
            okText: 'Так, повернути',
            okType: 'danger',
            cancelText: 'Ні, залишити',
            onOk() {
                return handleReturnTicket();
            },
            onCancel() {
                console.log('Скасовано повернення');
            },
        });
    };
    const menuItems = useMemo(() => {
        const items = [];
        if (ticketStatus !== "Returned") {
            items.push({
                key: 'download',
                label: 'Завантажити PDF',
                icon: <DownloadOutlined />,
                onClick: handleDownloadPDF,
            });
        }
        switch (ticketStatus) {
            case "Booked_And_Active":
                items.push({ type: 'divider' });
                items.push({
                    key: 'return',
                    label: 'Повернути квиток',
                    icon: <RollbackOutlined />,
                    danger: true,
                    onClick: showReturnConfirm,
                });
                break;

            case "Booked_And_Used":
                items.push({ type: 'divider' });
                items.push({
                    key: 'info',
                    label: 'Переглянути деталі поїздки',
                    icon: <ExclamationCircleOutlined />,
                    onClick: () => console.log("Поїздка вже завершена"),
                });
                break;

            case "Archieved":
                items.push({ type: 'divider' });
                items.push({
                    key: 'info',
                    label: 'Оцінити поїздку',
                    icon: <ExclamationCircleOutlined />,
                    onClick: () => console.log("Оцінка поїздки"),
                });
                break;

            case "Returned":
                items.push({
                    key: 'status',
                    label: 'Квиток повернуто',
                    disabled: true,
                });
                break;

            default:
                break;
        }

        return items;
    }, [ticketStatus]);
    const passengerName = [ticket.passenger_name, ticket.passenger_surname].filter(Boolean).join(" ");

    const isReturned = ticket.ticket_status === "Returned";
    const qualityModifier = isReturned ? "returned" : (QUALITY_CLASS_MODIFIERS[ticket.carriage_quality_class] ?? "default");
    const statusModifier = TICKET_STATUS_MODIFIERS[ticketStatus] ?? "default";

    return (
        <>
            {contextHolder}
            {messageContextHolder}
            <div className={`bpp-ticket bpp-class-${qualityModifier}`}>
                {/* Верхня частина: поїзд, маршрут, статус */}
                <div className="bpp-head">
                    <div className="bpp-head-top">
                        <span className="bpp-train">
                            <span className="bpp-train-number">Поїзд {changeTrainRouteIdIntoUkrainian(ticket.train_route_id)}</span>
                            <span className="bpp-full-route">
                                {stationTitleIntoUkrainian(ticket.full_route_starting_station_title)} — {stationTitleIntoUkrainian(ticket.full_route_ending_station_title)}
                            </span>
                        </span>
                        <span className={`bpp-status bpp-status-${statusModifier}`}>
                            {changeTicketBookingServerStatusIntoUkrainian(ticketStatus)}
                        </span>
                    </div>

                    <div className="bpp-route">
                        <div className="bpp-stop">
                            <span className="bpp-label">Відправлення</span>
                            <span className="bpp-station">{stationTitleIntoUkrainian(ticket.trip_starting_station_title)}</span>
                            <span className="bpp-time">{formatDate(ticket.departure_time)}</span>
                        </div>
                        <div className="bpp-route-line" aria-hidden="true">
                            <span className="bpp-route-dash" />
                            <FaTrain className="bpp-route-icon" />
                            <span className="bpp-route-dash" />
                        </div>
                        <div className="bpp-stop bpp-stop-end">
                            <span className="bpp-label">Прибуття</span>
                            <span className="bpp-station">{stationTitleIntoUkrainian(ticket.trip_ending_station_title)}</span>
                            <span className="bpp-time">{formatDate(ticket.arrival_time)}</span>
                        </div>
                    </div>
                </div>

                {/* Лінія відриву */}
                <div className="bpp-tear" aria-hidden="true" />

                {/* Нижня частина: QR, вагон, місце, пасажир, дії */}
                <div className="bpp-body">
                    <div className="bpp-qr">
                        <img src={ticket.qr_code} alt="QR Code" />
                    </div>

                    <div className="bpp-info">
                        <div className="bpp-tiles">
                            <div className="bpp-tile">
                                <span className="bpp-label">Вагон</span>
                                <span className="bpp-tile-value">{ticket.carriage_position_in_squad}</span>
                                <span className="bpp-tile-note">
                                    {changeCarriageTypeIntoUkrainian(ticket.carriage_type)}
                                    <span className="bpp-class-text">• Клас {ticket.carriage_quality_class}</span>
                                </span>
                            </div>
                            <div className="bpp-tile">
                                <span className="bpp-label">Місце</span>
                                <span className="bpp-tile-value">{ticket.place_in_carriage}</span>
                                <span className="bpp-tile-note">{ticket.place_in_carriage % 2 === 0 ? "Верхнє" : "Нижнє"}</span>
                            </div>
                        </div>

                        <div className="bpp-footer">
                            <div className="bpp-passenger">
                                <span className="bpp-passenger-icon"><UserOutlined /></span>
                                <span>
                                    <span className="bpp-label">Пасажир</span>
                                    <span className="bpp-passenger-name">{passengerName}</span>
                                </span>
                            </div>

                            <Dropdown menu={{ items: menuItems }} trigger={['hover']}>
                                <Button className="bpp-action-btn custom-action-btn">
                                    Дії з квитком
                                    <DownOutlined className="bpp-action-arrow" />
                                </Button>
                            </Dropdown>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}



// const handleDownloadPDF = async () => {
//     const token = localStorage.getItem("token");
//     try
//     {
//         const response = await fetch(`${SERVER_URL}/download-ticket-pdf`, {
//             method: "POST",
//             headers: {
//                 "Content-Type": "application/json",
//                 Authorization: `Bearer ${token}`
//             },
//         body: JSON.stringify(ticket)
//         });
//         if (!response.ok) {
//             let errorDetails;
//             try {
//                 errorDetails = await response.json();
//             } catch (e) {
//                 // Якщо це не JSON (наприклад, просто текст "Something went wrong"), читаємо як текст
//                 errorDetails = null;
//             }
//
//             // 2. Спробуємо прочитати як текст, якщо JSON не розпарсився
//             if (!errorDetails) {
//                 const errorText = await response.text();
//                 throw new Error(errorText || `Помилка сервера: ${response.status}`);
//             }
//             const errorMessage = errorDetails.message
//                 || errorDetails.title
//                 || JSON.stringify(errorDetails)
//                 || "Не вдалося завантажити файл";
//
//             throw new Error(errorMessage);
//         }
//         const blob = await response.blob();
//         const url = window.URL.createObjectURL(blob);
//
//         // 3. Створюємо невидимий елемент <a>
//         const link = document.createElement('a');
//         link.href = url;
//         // 4. Встановлюємо ім'я файлу (таке ж, як на бекенді)
//         link.setAttribute('download', `ticket_${ticket.full_ticket_id}.pdf`);
//
//         // 5. Додаємо в DOM, клікаємо і видаляємо
//         document.body.appendChild(link);
//         link.click();
//         link.parentNode.removeChild(link);
//
//         // 6. Очищаємо пам'ять
//         window.URL.revokeObjectURL(url);
//
//     }
//     catch (error) {
//         console.error("Download error:", error);
//     }
//
// };

// const handleReturnTicket =  async () => {
//     setIsReturning(true);
//     const token = localStorage.getItem("token");
//     try {
//         const response = await fetch(`${SERVER_URL}/return-ticket-for-current-user/${ticket.full_ticket_id}`, {
//             method: "DELETE",
//             headers: {
//                 "Content-Type": "application/json",
//                 Authorization: `Bearer ${token}`
//             },
//             body: JSON.stringify(ticket)
//         });
//         setTicketStatus("Returned");
//         if (!response.ok) {
//             let errorDetails;
//             try {
//                 errorDetails = await response.json();
//             } catch (e) {
//                 errorDetails = null;
//             }
//
//             const errorMessage = errorDetails.message
//                 || errorDetails.title
//                 || JSON.stringify(errorDetails)
//                 || "Не вдалося завантажити файл";
//
//             throw new Error(errorMessage);
//         }
//     }
//     catch (error) {
//         console.error("Return error:", error);
//     }
//     finally {
//         setIsReturning(false);
//     }
//     onRefresh();
//     onReturnClose();
// };