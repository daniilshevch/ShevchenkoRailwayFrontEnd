import React, { useState, useEffect } from "react";
import { Modal, Button, Spin } from "antd";
import { LeftOutlined, RightOutlined } from "@ant-design/icons";
import SingleTicketBookingProfilePage from "../SingleTicketBookingProfilePage/SingleTicketBookingProfilePage.jsx"; // Імпортуємо сторінку
import "./TicketBookingModal.css";

export default function TicketBookingModal({ visible, onClose, tickets, initialIndex, onRefresh }) {
    const [currentIndex, setCurrentIndex] = useState(0);

    useEffect(() => {
        if (visible && typeof initialIndex === 'number') {
            setCurrentIndex(initialIndex);
        }
    }, [visible, initialIndex]);

    if (!tickets || tickets.length === 0) return null;

    const handleNext = () => {
        if (currentIndex < tickets.length - 1) setCurrentIndex(prev => prev + 1);
    };
    const handlePrev = () => {
        if (currentIndex > 0) setCurrentIndex(prev => prev - 1);
    };

    return (
        <Modal
            open={visible}
            onCancel={onClose}
            footer={null}
            width={760}
            centered
            className="tbm-modal"
            title={
                <span className="tbm-title">
                    Квиток <span className="tbm-title-count">{currentIndex + 1} з {tickets.length}</span>
                </span>
            }
        >
            <div className="tbm-body">
                {tickets[currentIndex] ? (
                    <SingleTicketBookingProfilePage
                        ticket={tickets[currentIndex]}
                        key={tickets[currentIndex].full_ticket_id}
                        onRefresh={onRefresh}
                        onReturnClose={onClose}
                    />
                ) : (
                    <div className="tbm-loading">
                        <Spin />
                        <span>Оновлення даних...</span>
                    </div>
                )}

                {tickets.length > 1 && (
                    <div className="tbm-nav">
                        <Button
                            className="tbm-nav-btn"
                            icon={<LeftOutlined />}
                            onClick={handlePrev}
                            disabled={currentIndex === 0}
                        >
                            Попередній
                        </Button>

                        <div className="tbm-dots" aria-label={`${currentIndex + 1} / ${tickets.length}`}>
                            {tickets.map((ticket, index) => (
                                <span
                                    key={ticket.full_ticket_id ?? index}
                                    className={`tbm-dot${index === currentIndex ? " is-active" : ""}`}
                                />
                            ))}
                            <span className="tbm-counter">{currentIndex + 1} / {tickets.length}</span>
                        </div>

                        <Button
                            className="tbm-nav-btn"
                            onClick={handleNext}
                            disabled={currentIndex === tickets.length - 1}
                        >
                            Наступний <RightOutlined />
                        </Button>
                    </div>
                )}
            </div>
        </Modal>
    );
}