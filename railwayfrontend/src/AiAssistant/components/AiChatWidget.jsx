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
    ExpandAltOutlined,
    ShrinkOutlined,
    UserOutlined,
    ExportOutlined,
    HistoryOutlined,
    PlusOutlined,
    InfoCircleOutlined,
} from '@ant-design/icons';
import { useAiChat } from '../context/AiChatContext.js';
import { AI_CHAT_SUGGESTIONS } from '../aiChatSuggestions.js';
import AgentStepChips from './AgentStepChips.jsx';
import TrainScheduleCard from './TrainScheduleCard.jsx';
import TrainCarriagesCard from './TrainCarriagesCard.jsx';
import ReservationCard from './ReservationCard.jsx';
import PurchaseCard from './PurchaseCard.jsx';
import SavedChatsPanel from './SavedChatsPanel.jsx';
import { reserveRemainingTickets } from '../services/cartBridge.js';
import { isChronologicalMessage } from '../services/chatMessages.js';
import { openSitePage } from '../services/siteNavigation.js';
import { userAuthenticationService } from '../../../SystemUtils/UserAuthenticationService/UserAuthenticationService.js';
import './AiChatWidget.css';


const readCartCount = () => {
    try {
        return JSON.parse(localStorage.getItem("potentialTicketsCart"))?.potentialTicketsList?.length ?? 0;
    } catch {
        return 0;
    }
};

// Ширина панелі: тягнеться за лівий край або перемикається кнопкою; зберігається між візитами.
// Ключ з версією: зі зміною ширини за замовчуванням стара збережена (440) більше не діє.
const PANEL_WIDTH_KEY = "aiChatPanelWidth.v2";
const PANEL_WIDTH_COMPACT = 440;
// За замовчуванням схема місць у картці складу вміщує всі купе вагона в один ряд
// (від ~541 px: рядок вагона >= 460 px, див. @container у TrainCarriagesCard.css)
const PANEL_WIDTH_DEFAULT = 600;
const PANEL_WIDTH_WIDE = 720;
const PANEL_WIDTH_MIN = 360;
const PANEL_SIDE_GAP = 48; // відступ від лівого краю вікна, щоб панель не займала весь екран

const clampPanelWidth = (width) =>
    Math.round(Math.max(PANEL_WIDTH_MIN, Math.min(width, window.innerWidth - PANEL_SIDE_GAP)));

const readPanelWidth = () => {
    const saved = Number(localStorage.getItem(PANEL_WIDTH_KEY));
    return clampPanelWidth(saved > 0 ? saved : PANEL_WIDTH_DEFAULT);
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

// Кольори класів — як на сторінці пошуку (S фіолетовий, A червоний, B зелений, C синій)
const classModifier = (qualityClass) =>
    ["S", "A", "B", "C"].includes(qualityClass) ? qualityClass.toLowerCase() : "default";

// Тип вагона одним рядком: назва + пігулки класів «C 311 ₴» (місця — у підказці при наведенні).
// Два елементи-сусіди, бо стоять у спільній сітці картки: назви типів вирівнюються в колонку.
const CarriageTypeRow = ({ seat }) => {
    // у заглушки класів немає — тоді одна пігулка з мінімальною ціною типу
    const classes = seat.classes?.length > 0
        ? seat.classes
        : [{ name: "", free: seat.free, priceFrom: seat.priceFrom }];
    return (
        <>
            <span className="ai-carriage-type-name" title={`${seat.type}: вільно ${seat.free} з ${seat.total ?? "?"}`}>
                {seat.type}
            </span>
            <span className="ai-carriage-classes">
                {classes.map((seatClass) => (
                    <span
                        key={seatClass.name || "all"}
                        className={`ai-carriage-class is-${seatClass.free === 0 ? "sold-out" : classModifier(seatClass.name)}`}
                        title={`${seatClass.name ? `Клас ${seatClass.name}: ` : ""}${seatClass.free} місць · від ${seatClass.priceFrom} грн`}
                    >
                        {seatClass.name && <b>{seatClass.name}</b>}
                        {seatClass.priceFrom} ₴
                        <span className="ai-carriage-class-free">
                            <UserOutlined aria-hidden="true" />{seatClass.free}
                        </span>
                    </span>
                ))}
            </span>
        </>
    );
};

// onSale === false — у рейсу немає вагонів (у заглушки поля немає, тож undefined = продається)
const TrainSuggestionCard = ({ train, onSelect }) => {
    const notOnSale = train.onSale === false;
    return (
        <div className={`ai-train-card${notOnSale ? " is-not-on-sale" : ""}`}>
            <div className="ai-train-card-header">
                <div className="ai-train-ribbon">
                    <span className="ai-train-number">{train.trainNumber}</span>
                    {train.trainClass && (
                        <span className={`ai-train-class is-${classModifier(train.trainClass)}`} title={`Клас поїзда ${train.trainClass}`}>
                            {train.trainClass}
                        </span>
                    )}
                    {train.trainName && <span className="ai-train-name">{train.trainName}</span>}
                </div>
                {notOnSale ? (
                    <span className="ai-train-places is-none">Не продається</span>
                ) : (
                    <span className={`ai-train-places${train.freePlaces <= 5 ? " is-low" : ""}`}>
                        {train.freePlaces} місць
                    </span>
                )}
            </div>
            <div className="ai-train-route">
                <div>
                    <strong>{train.departure}</strong>
                    <span>{train.from.ukrainian}</span>
                </div>
                <span className="ai-train-duration" title={train.route ? `Маршрут поїзда: ${train.route}` : undefined}>
                    {train.duration}
                </span>
                <div className="ai-train-route-end">
                    <strong>
                        {train.arrival}
                        {train.arrivalNextDay && <sup className="ai-train-next-day">+1</sup>}
                    </strong>
                    <span>{train.to.ukrainian}</span>
                </div>
            </div>
            {train.seatTypes?.length > 0 && (
                <div className="ai-carriage-types">
                    {train.seatTypes.map((seat) => <CarriageTypeRow key={seat.type} seat={seat} />)}
                </div>
            )}
            <div className="ai-train-card-footer">
                {notOnSale
                    ? <span>Квитки на цей рейс не продаються</span>
                    : <span>від <strong>{train.priceFrom} ₴</strong></span>}
                <button type="button" className="ai-train-select" onClick={() => onSelect(train)}>
                    Переглянути <ArrowRightOutlined />
                </button>
            </div>
        </div>
    );
};

function AiChatWidget() {
    const {
        isOpen, messages, isResponding, status,
        toggleChat, closeChat, sendMessage, decidePurchase, stopResponding, clearHistory,
        isLoggedIn, savedChatsEnabled, activeChatId, chats, chatsError, isLoadingChat,
        loadChats, openSavedChat, renameSavedChat, deleteSavedChat,
    } = useAiChat();
    const [isChatListOpen, setIsChatListOpen] = useState(false);
    const showChatList = isChatListOpen && isLoggedIn && savedChatsEnabled;
    const [draft, setDraft] = useState("");
    const [cartCount, setCartCount] = useState(readCartCount);
    const [panelWidth, setPanelWidth] = useState(readPanelWidth);
    const [isResizing, setIsResizing] = useState(false);
    const inputRef = useRef(null);
    const messagesEndRef = useRef(null);
    const navigate = useNavigate();
    const location = useLocation();
    const { pathname } = location;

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
            // Esc у вікні підтвердження покупки закриває лише його
            if (event.key === "Escape" && !document.querySelector(".ai-purchase-modal")) closeChat();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, closeChat]);

    useEffect(() => {
        localStorage.setItem(PANEL_WIDTH_KEY, String(panelWidth));
    }, [panelWidth]);

    // Панель прив'язана до правого краю: тягнемо лівий край вліво — ширшає
    const handleResizeStart = (event) => {
        event.preventDefault();
        const startX = event.clientX;
        const startWidth = panelWidth;
        setIsResizing(true);
        const handleMove = (moveEvent) => {
            setPanelWidth(clampPanelWidth(startWidth + startX - moveEvent.clientX));
        };
        const handleUp = () => {
            setIsResizing(false);
            window.removeEventListener('pointermove', handleMove);
            window.removeEventListener('pointerup', handleUp);
        };
        window.addEventListener('pointermove', handleMove);
        window.addEventListener('pointerup', handleUp);
    };

    // Клавіатура: стрілки змінюють ширину на 40px
    const handleResizeKeyDown = (event) => {
        if (event.key === "ArrowLeft") setPanelWidth((width) => clampPanelWidth(width + 40));
        if (event.key === "ArrowRight") setPanelWidth((width) => clampPanelWidth(width - 40));
    };

    const isWide = panelWidth >= (PANEL_WIDTH_COMPACT + PANEL_WIDTH_WIDE) / 2;
    const togglePanelWidth = () =>
        setPanelWidth(clampPanelWidth(isWide ? PANEL_WIDTH_COMPACT : PANEL_WIDTH_WIDE));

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

    // Одразу на сторінку вагонів рейсу (як після «Обрати місце» в пошуку). Рейс без вагонів
    // і поїзди заглушки (id без рейсу) — на сторінку пошуку за тим самим маршрутом і датою.
    const handleTrainSelect = (train) => {
        const hasCarriagesPage = train.onSale !== false && !String(train.id).startsWith("mock-");
        navigate(hasCarriagesPage
            ? `/${train.id}/${train.from.english}/${train.to.english}/carriages`
            : `/search-trips/${train.from.english}/${train.to.english}?departure-date=${train.date}`);
        if (window.matchMedia("(max-width: 600px)").matches) {
            closeChat();
        }
    };

    // Сторінка вагонів сайту (там місце обирають і кладуть у кошик); фільтр типу — як у пошуку
    const handleOpenCarriages = (composition, carriageType) => {
        const query = carriageType ? `?type=${carriageType}` : "";
        navigate(`/${composition.trainRaceId}/${composition.tripFromId}/${composition.tripToId}/carriages${query}`);
        if (window.matchMedia("(max-width: 600px)").matches) {
            closeChat();
        }
    };

    const handleCheckout = async () => {
        if (!userAuthenticationService.getCurrentUser()) {
            navigate('/login', { state: { from: location } });
        } else {
            try {
                await reserveRemainingTickets();
                navigate("/ticket-booking");
            } catch (error) {
                console.error("Не вдалося почати оформлення:", error);
                navigate("/user-ticket-bookings/in-progress");
            }
        }
        if (window.matchMedia("(max-width: 600px)").matches) {
            closeChat();
        }
    };

    const handleOpenTickets = () => {
        navigate("/user-ticket-bookings/active");
        if (window.matchMedia("(max-width: 600px)").matches) closeChat();
    };

    // Квитки, куплені в цій розмові: їхня бронь теж «спливла», але картка має казати «Куплено»
    const purchasedTicketIds = new Set(messages.flatMap((message) => message.purchases ?? [])
        .filter((purchase) => purchase.status === "purchased")
        .flatMap((purchase) => purchase.tickets.map((ticket) => ticket.ticketId)));

    // Картки повідомлення, що підходять під умову; null — таких немає
    const renderCards = (message, isShown) => {
        const pick = (items) => (items ?? []).filter(isShown);
        const trains = pick(message.trains);
        const cards = [
            ...pick(message.schedules).map((schedule) => (
                <TrainScheduleCard key={`schedule:${schedule.id}`} schedule={schedule} />
            )),
            ...pick(message.compositions).map((composition) => (
                <TrainCarriagesCard key={`carriages:${composition.id}`} composition={composition} onOpenCarriages={handleOpenCarriages} />
            )),
            ...pick(message.navigations).map((navigation) => (
                <button
                    key={`navigation:${navigation.id}`}
                    type="button"
                    className="ai-navigation-card"
                    onClick={() => openSitePage(navigate, navigation)}
                    title="Відкрити ще раз"
                >
                    <ExportOutlined aria-hidden="true" />
                    <span>Відкрито: <b>{navigation.label}</b></span>
                </button>
            )),
            ...pick(message.reservations).map((reservation) => (
                <ReservationCard
                    key={`reservation:${reservation.id}`}
                    reservation={reservation}
                    isPurchased={purchasedTicketIds.has(reservation.ticket.id)}
                    onCheckout={handleCheckout}
                />
            )),
            ...pick(message.purchases).map((purchase) => (
                <PurchaseCard
                    key={`purchase:${purchase.id}`}
                    purchase={purchase}
                    isBusy={isResponding}
                    onDecide={decidePurchase}
                    onOpenTickets={handleOpenTickets}
                />
            )),
        ];
        if (trains.length > 0) {
            cards.push(
                <div key="trains" className="ai-train-list">
                    {trains.map((train) => (
                        <TrainSuggestionCard key={train.id} train={train} onSelect={handleTrainSelect} />
                    ))}
                </div>,
            );
        }
        return cards.length > 0 ? cards : null;
    };

    // Порядок у відповіді. Кілька інструментів — хронологія: чип, його картки, наступний чип...
    // і текст у кінці. Один інструмент — чип, текст, картки: відповідь не ховається під списком.
    // Купівля завжди перед текстом: він є відповіддю вже на рішення в картці
    const renderAssistantMessage = (message) => {
        const steps = message.steps ?? [];
        const isChronological = isChronologicalMessage(message);
        const stepIds = new Set(steps.map((step) => step.id));
        const isUnderChip = (card) => isChronological && stepIds.has(card.callId);
        return (
            <>
                {steps.length > 0 && (
                    <AgentStepChips
                        steps={steps}
                        renderCards={(step) => renderCards(message, (card) => isUnderChip(card) && card.callId === step.id)}
                    />
                )}
                {(message.content || (!message.pending && !message.purchases?.length)) && (
                    <div className="ai-chat-bubble">
                        {message.content ? <FormattedText text={message.content} /> : <p className="ai-chat-paragraph">…</p>}
                        {message.stopped && <span className="ai-chat-stopped">Відповідь зупинено</span>}
                    </div>
                )}
                {renderCards(message, (card) => !isUnderChip(card))}
            </>
        );
    };

    const lastMessage = messages[messages.length - 1];
    const isStepRunning = lastMessage?.steps?.some((step) => step.status === "running") ?? false;

    // Купівлю не перериваємо: кнопки «зупинити» під час неї немає
    const isPurchasing = messages.some((message) =>
        message.purchases?.some((purchase) => ["processing", "cancelling"].includes(purchase.status)));

    // На схемі вагонів знизу відкрита панель кошика — піднімаємо кнопку над нею
    const isAboveCart = pathname.endsWith("/carriages") && cartCount > 0;

    return (
        <>
            <section
                className={`ai-chat-panel${isOpen ? " is-open" : ""}${isAboveCart ? " is-above-cart" : ""}${isResizing ? " is-resizing" : ""}`}
                style={{ "--ai-chat-width": `${panelWidth}px` }}
                role="dialog"
                aria-label="Чат з AI-помічником"
                inert={!isOpen}
            >
                <div
                    className="ai-chat-resize-handle"
                    role="separator"
                    aria-orientation="vertical"
                    aria-label="Змінити ширину чату"
                    aria-valuenow={panelWidth}
                    tabIndex={0}
                    onPointerDown={handleResizeStart}
                    onKeyDown={handleResizeKeyDown}
                    onDoubleClick={togglePanelWidth}
                />
                <header className="ai-chat-header">
                    <div className="ai-chat-avatar" aria-hidden="true"><RobotOutlined /></div>
                    <div className="ai-chat-title">
                        <strong>AI-помічник</strong>
                        <span>Shevchenko Railway · прототип</span>
                    </div>
                    <Tooltip title={isWide ? "Звузити чат" : "Розширити чат"}>
                        <button type="button" className="ai-chat-header-button ai-chat-width-toggle" onClick={togglePanelWidth} aria-label={isWide ? "Звузити чат" : "Розширити чат"}>
                            {isWide ? <ShrinkOutlined /> : <ExpandAltOutlined />}
                        </button>
                    </Tooltip>
                    {isLoggedIn && savedChatsEnabled && (
                        <Tooltip title={showChatList ? "До розмови" : "Мої чати"}>
                            <button
                                type="button"
                                className={`ai-chat-header-button${showChatList ? " is-active" : ""}`}
                                onClick={() => {
                                    if (!showChatList) loadChats();
                                    setIsChatListOpen(!showChatList);
                                }}
                                aria-label="Мої чати"
                                aria-pressed={showChatList}
                            >
                                <HistoryOutlined />
                            </button>
                        </Tooltip>
                    )}
                    {isLoggedIn && savedChatsEnabled ? (
                        // Збережений чат лишається в списку: кнопка лише починає новий
                        <Tooltip title="Новий чат">
                            <button
                                type="button"
                                className="ai-chat-header-button"
                                onClick={() => { clearHistory(); setIsChatListOpen(false); }}
                                aria-label="Новий чат"
                                disabled={messages.length === 0 && !showChatList}
                            >
                                <PlusOutlined />
                            </button>
                        </Tooltip>
                    ) : (
                        <Tooltip title="Очистити розмову">
                            <button type="button" className="ai-chat-header-button" onClick={clearHistory} aria-label="Очистити розмову" disabled={messages.length === 0}>
                                <DeleteOutlined />
                            </button>
                        </Tooltip>
                    )}
                    <button type="button" className="ai-chat-header-button" onClick={closeChat} aria-label="Закрити чат">
                        <CloseOutlined />
                    </button>
                </header>

                {!isLoggedIn && savedChatsEnabled && (
                    <div className="ai-chat-guest-note" role="note">
                        <InfoCircleOutlined aria-hidden="true" />
                        <span className="ai-chat-guest-note-text">Ви не увійшли, тому цю розмову не буде збережено. Після входу чат почнеться заново.</span>
                        <button
                            type="button"
                            onClick={() => navigate("/login", { state: { from: { pathname: `${location.pathname}${location.search}` } } })}
                        >
                            Увійти
                        </button>
                    </div>
                )}

                {showChatList ? (
                    <SavedChatsPanel
                        chats={chats}
                        error={chatsError}
                        activeChatId={activeChatId}
                        onOpen={async (chatId) => {
                            await openSavedChat(chatId);
                            setIsChatListOpen(false);
                        }}
                        onNewChat={() => { clearHistory(); setIsChatListOpen(false); }}
                        onRename={renameSavedChat}
                        onDelete={deleteSavedChat}
                    />
                ) : (
                <div className="ai-chat-messages" aria-live="polite" aria-busy={isLoadingChat}>
                    {isLoadingChat && (
                        <div className="ai-chat-empty"><LoadingOutlined /> Відкриваю чат…</div>
                    )}
                    {messages.length === 0 && !isLoadingChat && (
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
                            {message.role === "assistant" ? renderAssistantMessage(message) : (
                                <div className="ai-chat-bubble"><FormattedText text={message.content} /></div>
                            )}
                        </div>
                    ))}

                    {/* поки виконується інструмент, «друкує» не показуємо: спінер уже є на чипі кроку.
                        Текст уже пишеться, а картки чекають кінця відповіді — підказуємо, що вони будуть */}
                    {isResponding && !isStepRunning && (status || !lastMessage?.content || lastMessage?.cardsPending) && (
                        <div className="ai-chat-status">
                            <LoadingOutlined /> {status ?? (lastMessage?.content && lastMessage?.cardsPending ? "Готую картки…" : "Помічник друкує…")}
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>
                )}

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
                    {isResponding && !isPurchasing ? (
                        <button type="button" className="ai-chat-send is-stop" onClick={stopResponding} aria-label="Зупинити відповідь">
                            <PauseOutlined />
                        </button>
                    ) : (
                        <button type="submit" className="ai-chat-send" disabled={!draft.trim() || isResponding} aria-label="Надіслати">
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
