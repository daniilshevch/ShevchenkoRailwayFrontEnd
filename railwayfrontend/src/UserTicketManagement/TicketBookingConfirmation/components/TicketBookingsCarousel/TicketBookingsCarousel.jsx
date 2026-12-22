import React, { useEffect, useRef, useState } from "react";
import { Carousel, Form, Button, Steps, Spin } from "antd";
import SingleTicketBookingConfirmationInfoComponent
    from "../SingleTicketBookingArrangementInfo/SingleTicketBookingConfirmationInfoComponent.jsx";
import {useNavigate} from "react-router-dom";
import {
    CloseCircleFilled,
    ClockCircleFilled,
    CheckCircleFilled,
    SearchOutlined,
    ShoppingCartOutlined,
    LeftOutlined,
    RightOutlined,
    CheckOutlined
} from '@ant-design/icons';
import {TicketTimer} from "../../../../../SystemUtils/UserTicketCart/TicketTimer/TicketTimer.jsx";
import {
    ticketBookingProcessingService
} from "../../../../../SystemUtils/UserTicketCart/TicketManagementService/TicketBookingProcessingService.js";
import "./TicketBookingsCarousel.css";


function TicketBookingsCarousel({tickets, loading, onSubmit, potentialTicketCartState, potentialTicketCartDispatch})
{
    const [form] = Form.useForm();
    const carouselRef = useRef(null);
    const [current, setCurrent] = useState(0);
    const navigate = useNavigate();

    const total = tickets.length;
    const renderStepItems = tickets.map((t, idx) => {
        const isCurrent = idx === current;

        if (t.ticket_status === "EXPIRED") {
            return {
                className: 'tbc-step tbc-step-expired',
                title: <span className="tbc-step-title">Квиток {idx + 1}</span>,
                status: 'error',
                icon: <ClockCircleFilled className="tbc-step-icon" />,
                description: <span className="tbc-step-status">Резервація прострочена</span>
            };
        }

        if (t.ticket_status !== "RESERVED") {
            return {
                className: 'tbc-step tbc-step-failed',
                title: <span className="tbc-step-title">Квиток {idx + 1}</span>,
                status: 'error',
                icon: <CloseCircleFilled className="tbc-step-icon" />,
                description: <span className="tbc-step-status">Місце зайняте</span>
            };
        }

        return {
            className: `tbc-step ${isCurrent ? 'tbc-step-current' : 'tbc-step-reserved'}`,
            title: <span className="tbc-step-title">Квиток {idx + 1}</span>,
            status: 'finish',
            icon: <CheckCircleFilled className="tbc-step-icon" />,
            description: (
                <span className="tbc-step-desc">
                    <span className="tbc-step-status">{'Успішно зарезервовано'}</span>
                    <span className="tbc-step-timer">
                        <TicketTimer
                            expirationTime={t.booking_expiration_time}
                            onExpire={() => {
                                potentialTicketCartDispatch({
                                    type: "CHANGE_TICKET_STATUS_FOR_CART",
                                    ticket: { ...t, ticket_status: "EXPIRED" }
                                });
                            }}
                        />
                    </span>
                </span>
            )
        };
    });

    const handleConfirm = () => {
        const values = form.getFieldsValue();
        ticketBookingProcessingService.FILL_TICKETS_WITH_PASSENGER_INFO(tickets, values, potentialTicketCartDispatch);
        navigate("/ticket-booking-completion");
    }
    // Введене одразу потрапляє в кошик (сторінка зберігає його в localStorage), тому не губиться,
    // якщо піти зі сторінки, не натиснувши «Підтвердити»
    const handleValuesChange = (changedValues, allValues) => {
        Object.keys(changedValues.passengers ?? {}).forEach((idx) => {
            const ticket = tickets[idx];
            const passenger = allValues.passengers?.[idx];
            if (!ticket || !passenger) {
                return;
            }
            potentialTicketCartDispatch({
                type: "SET_PASSENGER_INFO",
                ticket,
                passengerInfo: {
                    passenger_name: passenger.firstName ?? "",
                    passenger_surname: passenger.lastName ?? ""
                }
            });
        });
    };
    // Поля форми йдуть за номером квитка в списку, а список може змінитися під час введення
    // (квиток додав AI-помічник, якийсь прибрали), тому щоразу заповнюємо їх з кошика
    useEffect(() => {
        if (tickets.length > 0) {
            form.setFieldsValue({
                passengers: tickets.map(t => ({
                    firstName: t.passenger_trip_info?.passenger_name ?? "",
                    lastName: t.passenger_trip_info?.passenger_surname ?? ""
                }))
            });
        }
    }, [tickets, form]);

    const handleStepChange = (step) => {
        carouselRef.current?.goTo(step);
        setCurrent(step);
    };
    const go = async (delta) => {
        const target = Math.min(Math.max(current + delta, 0), total - 1);
        carouselRef.current?.goTo(target);
        setCurrent(target);
    };
    return (
        <div className="tbc-page">
            <section className="tbc-hero">
                <div className="tbc-hero-inner">
                    <span className="tbc-hero-eyebrow">Крок 2 з 3 · Дані пасажирів</span>
                    <h1 className="tbc-hero-title">Оформлення квитків</h1>
                    <p className="tbc-hero-subtitle">
                        Перевірте деталі поїздки та вкажіть ім'я і прізвище пасажира для кожного квитка
                    </p>
                </div>
            </section>

            <div className="tbc-content">
                <div className="tbc-panel">
                {loading ? (
                        <div className="tbc-loading">
                            <Spin size="large" />
                            <span>Завантаження квитків...</span>
                        </div>
                ) : total > 0 ? (
                    <>
                <div className="tbc-steps">
                    <Steps
                        size="small"
                        current={current}
                        onChange={handleStepChange}
                        items={renderStepItems}
                        type="navigation"
                    />
                </div>
                <Form form={form} layout="vertical" className="tbc-form" onValuesChange={handleValuesChange}>
                    <Carousel
                        ref={carouselRef}
                        dots
                        infinite={false}
                        draggable
                        adaptiveHeight
                        afterChange={(i) => setCurrent(i)}
                    >
                        {tickets.map((t, idx) => (
                            <div key={`ticket-slide-${idx}`}>
                                <SingleTicketBookingConfirmationInfoComponent
                                    ticket={t}
                                    index={idx}
                                    total={total}
                                    namePrefix={["passengers", idx]}
                                    potentialTicketCartState={potentialTicketCartState}
                                    potentialTicketCartDispatch={potentialTicketCartDispatch}
                                />
                            </div>
                        ))}
                    </Carousel>

                    <div className="tbc-nav">
                        <Button className="tbc-nav-btn" icon={<LeftOutlined />} onClick={() => {go(-1)}} disabled={current === 0}>
                            Назад
                        </Button>

                        <span className="tbc-counter">
                            {current + 1}/{total}
                        </span>

                        <div className="tbc-nav-right">
                            <Button
                                className="tbc-nav-btn tbc-next-btn"
                                onClick={() => {go(+1)}}
                                disabled={current === total - 1}
                            >
                                Далі <RightOutlined />
                            </Button>
                            <Button type="primary" className="tbc-confirm-btn" icon={<CheckOutlined />} onClick={() => handleConfirm()}>
                                Підтвердити
                            </Button>
                        </div>
                    </div>
                </Form>
                    </>) :(
                    <div className="tbc-empty">
                        <span className="tbc-empty-icon"><ShoppingCartOutlined /></span>
                        <div className="tbc-empty-title">Ваш кошик квитків порожній</div>
                        <div className="tbc-empty-text">Поверніться до пошуку доступних поїздів і оберіть квитки для подорожі</div>
                        <Button type="primary" size="large" className="tbc-empty-btn" icon={<SearchOutlined />} onClick={() => navigate('/')}>
                            До пошуку
                        </Button>
                    </div>
                )}
                </div>
            </div>
        </div>
    );
}
export default TicketBookingsCarousel;



// const handleConfirm = () =>
// {
//     const values = form.getFieldsValue();
//     const completedTicketsWithPassengerTripInfo = tickets.map((ticket, idx) => {
//         const passenger_info = values.passengers?.[idx] || {};
//         return {
//             ...ticket,
//             status: "RESERVED_WITH_PASSENGER_TRIP_INFO",
//             passenger_trip_info: {
//                 passenger_name: passenger_info.firstName || "",
//                 passenger_surname: passenger_info.lastName || ""
//             }
//         };
//     });
//     potentialTicketCartDispatch({type: "CLEAR_CART"});
//     for(const ticket of completedTicketsWithPassengerTripInfo)
//     {
//         potentialTicketCartDispatch({type: "ADD_TICKET", ticket: ticket});
//     }
//     localStorage.setItem("potentialTicketsCart", JSON.stringify({
//         potentialTicketsList: completedTicketsWithPassengerTripInfo}));
//     navigate("/ticket-booking-completion");
// }

// useEffect(() => {
//     form.setFieldsValue({
//         passengers: tickets.map(() => ({ firstName: "", lastName: "" })),
//     });
//     setCurrent(0);
// }, [total, form]);