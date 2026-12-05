import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Tooltip } from 'antd';
import {
    RobotOutlined,
    CloseOutlined,
    SendOutlined,
    DeleteOutlined,
    LoadingOutlined,
    ArrowRightOutlined,
    PauseOutlined,
} from '@ant-design/icons';
import { useAiChat } from '../context/AiChatContext.js';
import { AI_CHAT_SUGGESTIONS } from '../aiChatSuggestions.js';
import './AiChatWidget.css';


const readCartCount = () => {
    try {
        return JSON.parse(localStorage.getItem("potentialTicketsCart"))?.potentialTicketsList?.length ?? 0;
    } catch {
        return 0;
    }
};

// Мінімальний markdown: **жирний** і переноси рядків
const FormattedText = ({ text }) => text.split("\n").map((line, lineIndex) => (
    <p key={lineIndex} className="ai-chat-paragraph">
        {line.split(/(\*\*[^*]+\*\*)/g).map((part, partIndex) =>
            part.startsWith("**") && part.endsWith("**")
                ? <strong key={partIndex}>{part.slice(2, -2)}</strong>
                : part
        )}
    </p>
));

const TrainSuggestionCard = ({ train, onSelect }) => (
    <div className="ai-train-card">
        <div className="ai-train-card-header">
            <span className="ai-train-number">{train.trainNumber}</span>
            <span className="ai-train-name">{train.trainName}</span>
            <span className={`ai-train-places${train.freePlaces <= 5 ? " is-low" : ""}`}>
                {train.freePlaces} місць
            </span>
        </div>
        <div className="ai-train-route">
            <div>
                <strong>{train.departure}</strong>
                <span>{train.from.ukrainian}</span>
            </div>
            <span className="ai-train-duration">{train.duration}</span>
            <div className="ai-train-route-end">
                <strong>{train.arrival}</strong>
                <span>{train.to.ukrainian}</span>
            </div>
        </div>
        <div className="ai-train-card-footer">
            <span>від <strong>{train.priceFrom} ₴</strong></span>
            <button type="button" className="ai-train-select" onClick={() => onSelect(train)}>
                Переглянути <ArrowRightOutlined />
            </button>
        </div>
    </div>
);

function AiChatWidget() {
    const {
        isOpen, messages, isResponding, status,
        toggleChat, closeChat, sendMessage, stopResponding, clearHistory,
    } = useAiChat();
    const [draft, setDraft] = useState("");
    const [cartCount, setCartCount] = useState(readCartCount);
    const inputRef = useRef(null);
    const messagesEndRef = useRef(null);
    const navigate = useNavigate();
    const { pathname } = useLocation();

    useEffect(() => {
        const updateCartCount = () => setCartCount(readCartCount());
        window.addEventListener('cartUpdated', updateCartCount);
        window.addEventListener('storage', updateCartCount);
        return () => {
            window.removeEventListener('cartUpdated', updateCartCount);
            window.removeEventListener('storage', updateCartCount);
        };
    }, []);

    useEffect(() => {
        if (isOpen) {
            inputRef.current?.focus();
        }
    }, [isOpen]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ block: "end" });
    }, [messages, status, isOpen]);

    useEffect(() => {
        if (!isOpen) return undefined;
        const handleKeyDown = (event) => {
            if (event.key === "Escape") closeChat();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, closeChat]);

    const handleSubmit = (event) => {
        event.preventDefault();
        if (!draft.trim() || isResponding) return;
        sendMessage(draft);
        setDraft("");
    };

    const handleInputKeyDown = (event) => {
        if (event.key === "Enter" && !event.shiftKey) {
            handleSubmit(event);
        }
    };

    const handleTrainSelect = (train) => {
        navigate(`/search-trips/${train.from.english}/${train.to.english}?departure-date=${train.date}`);
        if (window.matchMedia("(max-width: 600px)").matches) {
            closeChat();
        }
    };

    // На схемі вагонів знизу відкрита панель кошика — піднімаємо кнопку над нею
    const isAboveCart = pathname.endsWith("/carriages") && cartCount > 0;

    return (
        <>
            <section
                className={`ai-chat-panel${isOpen ? " is-open" : ""}${isAboveCart ? " is-above-cart" : ""}`}
                role="dialog"
                aria-label="Чат з AI-помічником"
                inert={!isOpen}
            >
                <header className="ai-chat-header">
                    <div className="ai-chat-avatar" aria-hidden="true"><RobotOutlined /></div>
                    <div className="ai-chat-title">
                        <strong>AI-помічник</strong>
                        <span>Shevchenko Railway · прототип</span>
                    </div>
                    <Tooltip title="Очистити розмову">
                        <button type="button" className="ai-chat-header-button" onClick={clearHistory} aria-label="Очистити розмову" disabled={messages.length === 0}>
                            <DeleteOutlined />
                        </button>
                    </Tooltip>
                    <button type="button" className="ai-chat-header-button" onClick={closeChat} aria-label="Закрити чат">
                        <CloseOutlined />
                    </button>
                </header>

                <div className="ai-chat-messages" aria-live="polite">
                    {messages.length === 0 && (
                        <div className="ai-chat-empty">
                            <div className="ai-chat-empty-icon" aria-hidden="true"><RobotOutlined /></div>
                            <h3>Чим можу допомогти?</h3>
                            <p>Знайду поїзд, підкажу з місцями або поясню, як повернути квиток.</p>
                            <div className="ai-chat-suggestions">
                                {AI_CHAT_SUGGESTIONS.map((suggestion) => (
                                    <button key={suggestion} type="button" className="ai-chat-suggestion" onClick={() => sendMessage(suggestion)}>
                                        {suggestion}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {messages.map((message) => (
                        <div key={message.id} className={`ai-chat-message is-${message.role}${message.error ? " is-error" : ""}`}>
                            {(message.content || !message.pending) && (
                                <div className="ai-chat-bubble">
                                    {message.content ? <FormattedText text={message.content} /> : <p className="ai-chat-paragraph">…</p>}
                                    {message.stopped && <span className="ai-chat-stopped">Відповідь зупинено</span>}
                                </div>
                            )}
                            {message.trains && (
                                <div className="ai-train-list">
                                    {message.trains.map((train) => (
                                        <TrainSuggestionCard key={train.id} train={train} onSelect={handleTrainSelect} />
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}

                    {isResponding && (status || !messages[messages.length - 1]?.content) && (
                        <div className="ai-chat-status">
                            <LoadingOutlined /> {status ?? "Помічник друкує…"}
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                <form className="ai-chat-input" onSubmit={handleSubmit}>
                    <textarea
                        ref={inputRef}
                        rows={1}
                        value={draft}
                        onChange={(event) => setDraft(event.target.value)}
                        onKeyDown={handleInputKeyDown}
                        placeholder="Напишіть запитання…"
                        aria-label="Повідомлення помічнику"
                    />
                    {isResponding ? (
                        <button type="button" className="ai-chat-send is-stop" onClick={stopResponding} aria-label="Зупинити відповідь">
                            <PauseOutlined />
                        </button>
                    ) : (
                        <button type="submit" className="ai-chat-send" disabled={!draft.trim()} aria-label="Надіслати">
                            <SendOutlined />
                        </button>
                    )}
                </form>
            </section>

            <button
                type="button"
                className={`ai-chat-launcher${isOpen ? " is-open" : ""}${isAboveCart ? " is-above-cart" : ""}`}
                onClick={toggleChat}
                aria-label={isOpen ? "Закрити чат з помічником" : "Відкрити чат з помічником"}
                aria-expanded={isOpen}
            >
                {isOpen ? <CloseOutlined /> : <RobotOutlined />}
                {!isOpen && <span className="ai-chat-launcher-label">Помічник</span>}
            </button>
        </>
    );
}

export default AiChatWidget;
