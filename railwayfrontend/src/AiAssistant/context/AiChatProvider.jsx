import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AiChatContext } from './AiChatContext.js';
import { AI_AGENT_MOCK } from '../aiAssistantConfig.js';
import {
    streamAgentReply as streamRealAgentReply,
    streamPurchaseDecision,
    fetchChats,
    fetchChatMessages,
    renameChat,
    deleteChat,
} from '../services/agentService.js';
import { addReservedTicket, removePurchasedTickets } from '../services/cartBridge.js';
import { applyCardEvent } from '../services/chatMessages.js';
import {
    userAuthenticationService,
    AUTH_CHANGED_EVENT,
} from '../../../SystemUtils/UserAuthenticationService/UserAuthenticationService.js';
import { openSitePage } from '../services/siteNavigation.js';
import { streamAgentReply as streamMockAgentReply } from '../services/mockAgentService.js';

const streamAgentReply = AI_AGENT_MOCK ? streamMockAgentReply : streamRealAgentReply;

// Збережені чати є лише у справжнього агента (заглушка нічого не зберігає)
const SAVED_CHATS_ENABLED = !AI_AGENT_MOCK;

const HISTORY_STORAGE_KEY = "aiChatHistory";
// id розмови на сервері агента: з ним агент пам'ятає попередні репліки й результати пошуку.
// Історія вище — лише для відображення (картки, тексти), агенту вона не надсилається.
const THREAD_STORAGE_KEY = "aiChatThreadId";
// Чия поточна розмова (id користувача або "anonymous"). Вихід з акаунта перезавантажує
// сторінку, а sessionStorage лишається, — без цього наступна людина побачила б чужий чат.
const OWNER_STORAGE_KEY = "aiChatOwner";

const readUserId = () => userAuthenticationService.getCurrentUser()?.id ?? null;
const ownerOf = (userId) => userId ?? "anonymous";

const mapPurchases = (message, updater) =>
    (message.purchases ? { ...message, purchases: message.purchases.map(updater) } : message);

// Сторінку перезавантажили посеред купівлі: відповіді вже не дочекаємось, а квитки могли купитися
const interruptedPurchase = (message) => mapPurchases(message, (purchase) =>
    (["processing", "cancelling"].includes(purchase.status) ? { ...purchase, status: "unknown" } : purchase));

// Нове повідомлення замість кнопки скасовує покупку (так само робить і агент)
const cancelPendingPurchases = (message) => {
    if (!message.purchases?.some((purchase) => purchase.status === "pending")) return message;
    return {
        ...mapPurchases(message, (purchase) =>
            (purchase.status === "pending" ? { ...purchase, status: "cancelled" } : purchase)),
        steps: message.steps?.map((step) => (step.status === "waiting" ? { ...step, status: "done" } : step)),
    };
};

// Розмова з цієї вкладки — лише якщо вона того самого користувача, що й зараз
const loadSession = (userId) => {
    if (sessionStorage.getItem(OWNER_STORAGE_KEY) !== ownerOf(userId)) {
        return { messages: [], threadId: null };
    }
    try {
        return {
            messages: (JSON.parse(sessionStorage.getItem(HISTORY_STORAGE_KEY)) ?? []).map(interruptedPurchase),
            threadId: sessionStorage.getItem(THREAD_STORAGE_KEY),
        };
    } catch {
        return { messages: [], threadId: null };
    }
};

const createId = () => `${Date.now()}-${Math.random().toString(16).slice(2)}`;

// Що бачить користувач зараз: агент отримує це разом із повідомленням.
// path з query (дата пошуку, фільтр типу); агент сам розбирає відомі сторінки
const getPageContext = (pathname, search) => {
    const path = `${pathname}${search}`;
    if (pathname.endsWith("/carriages")) return { page: "carriages", path };
    if (pathname.startsWith("/search-trips")) return { page: "search-results", path };
    if (pathname.startsWith("/ticket-booking")) return { page: "booking", path };
    if (pathname.startsWith("/user-ticket-bookings")) return { page: "my-tickets", path };
    return { page: "home", path };
};

export function AiChatProvider({ children }) {
    const [userId, setUserId] = useState(readUserId);
    const [isOpen, setIsOpen] = useState(false);
    const [session] = useState(() => loadSession(userId));
    const [messages, setMessages] = useState(session.messages);
    const [isResponding, setIsResponding] = useState(false);
    const [status, setStatus] = useState(null);
    const [threadId, setThreadId] = useState(session.threadId);
    // Збережені чати користувача: null — ще не завантажено (або анонім)
    const [chats, setChats] = useState(null);
    const [chatsError, setChatsError] = useState(null);
    const [isLoadingChat, setIsLoadingChat] = useState(false);
    const abortControllerRef = useRef(null);
    // Відповідь, на яку чекаємо зараз. Якщо розмову закрили, а запит ще йде (купівлю не
    // обриваємо), його завершення не має вплинути на вже нову відповідь
    const activeRunRef = useRef(null);
    const sessionOwnerRef = useRef(ownerOf(userId));
    const { pathname, search } = useLocation();
    const navigate = useNavigate();

    // Хто увійшов: перевіряємо після входу через Google (подія), у іншій вкладці (storage)
    // і при переході між сторінками (вхід формою веде на іншу сторінку; токен міг прострочитись)
    useEffect(() => {
        const refreshUser = () => setUserId(readUserId());
        refreshUser();
        window.addEventListener(AUTH_CHANGED_EVENT, refreshUser);
        window.addEventListener('storage', refreshUser);
        return () => {
            window.removeEventListener(AUTH_CHANGED_EVENT, refreshUser);
            window.removeEventListener('storage', refreshUser);
        };
    }, [pathname]);

    const loadChats = useCallback(async () => {
        if (!SAVED_CHATS_ENABLED || !readUserId()) return;
        try {
            setChats(await fetchChats());
            setChatsError(null);
        } catch (error) {
            setChatsError(error.message);
        }
    }, []);

    // Розмову закривають (інший чат, новий чат, вихід): поточна відповідь більше не потрібна
    const abandonRun = useCallback(() => {
        abortControllerRef.current?.abort();
        abortControllerRef.current = null;
        activeRunRef.current = null;
        setStatus(null);
        setIsResponding(false);
    }, []);

    // Інший користувач (вхід, вихід, інший акаунт) — анонімний чат не переходить в акаунт,
    // а чат акаунта не лишається після виходу: починаємо з чистого аркуша
    useEffect(() => {
        const owner = ownerOf(userId);
        if (sessionOwnerRef.current !== owner) {
            sessionOwnerRef.current = owner;
            abandonRun();
            setMessages([]);
            setThreadId(null);
        }
        setChats(null);
        if (userId) loadChats();
    }, [userId, loadChats, abandonRun]);

    useEffect(() => {
        // Незавершена відповідь не зберігається, щоб після перезавантаження не лишався «порожній» пузир
        const completedMessages = messages.filter((message) => !message.pending);
        sessionStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(completedMessages));
        sessionStorage.setItem(OWNER_STORAGE_KEY, sessionOwnerRef.current);
    }, [messages]);

    useEffect(() => {
        if (threadId) sessionStorage.setItem(THREAD_STORAGE_KEY, threadId);
        else sessionStorage.removeItem(THREAD_STORAGE_KEY);
    }, [threadId]);

    useEffect(() => () => abortControllerRef.current?.abort(), []);

    const updateMessage = (id, updater) => {
        setMessages((current) => current.map((message) => (message.id === id ? updater(message) : message)));
    };

    // Події, однакові для нового повідомлення і продовження після картки купівлі
    const handleStreamEvent = useCallback((assistantId, event, onCard) => {
        if (event.type === "thread") {
            setThreadId(event.threadId);
        } else if (event.type === "tool_start") {
            // Крок агента лишається в повідомленні: під відповіддю видно, що він робив
            setStatus(null);
            updateMessage(assistantId, (message) => ({
                ...message,
                steps: [...(message.steps ?? []), { ...event.step, status: "running" }],
            }));
        } else if (event.type === "tool_step") {
            // Крок, який інструмент робить сам: новий — у кінець, знайомий (той самий key) — оновлюємо
            updateMessage(assistantId, (message) => ({
                ...message,
                steps: message.steps?.map((step) => {
                    if (step.id !== event.id) return step;
                    const substeps = step.substeps ?? [];
                    const isKnown = substeps.some((item) => item.key === event.substep.key);
                    return {
                        ...step,
                        substeps: isKnown
                            ? substeps.map((item) => (item.key === event.substep.key ? event.substep : item))
                            : [...substeps, event.substep],
                    };
                }),
            }));
        } else if (event.type === "tool_steps") {
            updateMessage(assistantId, (message) => applyCardEvent(message, event));
        } else if (event.type === "tool_end") {
            updateMessage(assistantId, (message) => ({
                ...message,
                steps: (message.steps ?? []).map((step) =>
                    step.id === event.id ? { ...step, status: event.status } : step),
            }));
        } else if (event.type === "status") {
            setStatus(event.text);
        } else if (event.type === "text") {
            setStatus(null);
            updateMessage(assistantId, (message) => ({ ...message, content: message.content + event.delta }));
        } else if (event.type === "purchase") {
            // Картка купівлі не чекає на текст: вона і є відповіддю, а підсумок потрібен одразу
            if (event.purchase.status === "purchased") removePurchasedTickets(event.purchase.tickets);
            updateMessage(assistantId, (message) => ({
                ...applyCardEvent(message, event),
                steps: message.steps?.map((step) =>
                    step.id === event.purchase.id && event.purchase.status === "pending"
                        ? { ...step, status: "waiting" } : step),
            }));
        } else {
            // Дії, які мають статися саме зараз, не чекають на текст: бронь — у кошик,
            // сторінка — відкривається. Відкладається лише малювання картки в чаті
            if (event.type === "reservation") {
                addReservedTicket(event.reservation.ticket);
            } else if (event.type === "navigate") {
                openSitePage(navigate, event.navigation);
                if (window.matchMedia("(max-width: 600px)").matches) setIsOpen(false);
            }
            onCard(event);
        }
    }, [navigate]);

    const sendMessage = useCallback(async (text) => {
        const content = text.trim();
        if (!content || isResponding) return;

        const userMessage = { id: createId(), role: "user", content };
        const assistantId = createId();
        const history = [...messages.map(cancelPendingPurchases), userMessage];

        setMessages([...history, { id: assistantId, role: "assistant", content: "", trains: null, pending: true }]);
        setIsOpen(true);
        setIsResponding(true);

        const abortController = new AbortController();
        abortControllerRef.current = abortController;
        activeRunRef.current = assistantId;

        // Картки приходять, щойно інструмент відпрацював, — ще до тексту моделі. Якщо інструмент
        // один, вони чекають: чип -> текст (по словах) -> картки. Щойно модель викликала другий,
        // відповідь стає хронологічною (див. isChronologicalMessage): кожна картка — одразу під
        // своїм чипом, а текст після всіх
        let toolCalls = 0;
        const bufferedCards = [];
        const revealCards = (message) => ({ ...bufferedCards.reduce(applyCardEvent, message), cardsPending: false });

        try {
            await streamAgentReply({
                // Повідомлення-помилки ("Не вдалося отримати відповідь") агенту не надсилаємо
                messages: history
                    .filter((message) => !message.error)
                    .map(({ role, content: messageContent }) => ({ role, content: messageContent })),
                threadId,
                pageContext: getPageContext(pathname, search),
                signal: abortController.signal,
                onEvent: (event) => {
                    if (event.type === "tool_start") {
                        toolCalls += 1;
                        if (toolCalls > 1 && bufferedCards.length > 0) {
                            const earlierCards = bufferedCards.splice(0);
                            updateMessage(assistantId, (message) =>
                                ({ ...earlierCards.reduce(applyCardEvent, message), cardsPending: false }));
                        }
                    }
                    handleStreamEvent(assistantId, event, (card) => {
                        if (toolCalls > 1) {
                            updateMessage(assistantId, (message) => applyCardEvent(message, card));
                            return;
                        }
                        bufferedCards.push(card);
                        updateMessage(assistantId, (message) =>
                            message.cardsPending ? message : { ...message, cardsPending: true });
                    });
                },
            });
            updateMessage(assistantId, (message) => ({ ...revealCards(message), pending: false }));
        } catch (error) {
            const wasStopped = error?.name === "AbortError";
            // зупинили чи збій — картки, що вже прийшли, однаково показуємо: дані в них правильні
            updateMessage(assistantId, (message) => ({
                ...revealCards(message),
                // крок, що не встиг завершитись, не має крутитися вічно
                steps: message.steps?.map((step) =>
                    step.status === "running" ? { ...step, status: wasStopped ? "stopped" : "error" } : step),
                pending: false,
                error: !wasStopped,
                stopped: wasStopped,
                content: wasStopped
                    ? message.content
                    : "Не вдалося отримати відповідь. Спробуйте ще раз трохи пізніше.",
            }));
        } finally {
            if (activeRunRef.current === assistantId) {
                activeRunRef.current = null;
                abortControllerRef.current = null;
                setStatus(null);
                setIsResponding(false);
            }
            // новий чат з'явився в списку, а цей піднявся нагору
            loadChats();
        }
    }, [isResponding, messages, pathname, search, threadId, loadChats, handleStreamEvent]);

    // Рішення з картки купівлі. Запит навмисно без AbortController: обірвати його посеред
    // транзакції означало б не дізнатися, чи куплено квитки
    const decidePurchase = useCallback(async (purchaseId, action, passengers) => {
        const target = messages.find((message) => message.purchases?.some((item) => item.id === purchaseId));
        if (!target || isResponding) return;
        const runId = createId();
        activeRunRef.current = runId;
        setIsResponding(true);

        const setPurchase = (status, errorText = null, stepStatus = null) => updateMessage(target.id, (message) => ({
            ...mapPurchases(message, (item) => (item.id === purchaseId ? { ...item, status, errorText } : item)),
            steps: message.steps?.map((step) =>
                step.id === purchaseId && stepStatus ? { ...step, status: stepStatus } : step),
        }));
        setPurchase(action === "confirm" ? "processing" : "cancelling", null, "running");

        let hasResult = false;
        try {
            await streamPurchaseDecision({
                threadId,
                purchaseId,
                action,
                passengers,
                pageContext: getPageContext(pathname, search),
                onEvent: (event) => {
                    if (event.type === "purchase" && event.purchase.id === purchaseId) hasResult = true;
                    handleStreamEvent(target.id, event, (card) =>
                        updateMessage(target.id, (message) => applyCardEvent(message, card)));
                },
            });
            if (!hasResult) setPurchase("unknown", null, "error");
        } catch (error) {
            // Підсумок уже є — збій лише в тексті моделі, картка й так каже головне
            if (!hasResult) {
                if (error.status === 409) setPurchase("stale", error.message, "stopped");
                else if (error.status >= 400 && error.status < 500) setPurchase("pending", error.message, "waiting");
                else setPurchase("unknown", null, "error");
            }
        } finally {
            if (activeRunRef.current === runId) {
                activeRunRef.current = null;
                setStatus(null);
                setIsResponding(false);
            }
            loadChats();
        }
    }, [messages, isResponding, threadId, pathname, search, handleStreamEvent, loadChats]);

    const stopResponding = useCallback(() => abortControllerRef.current?.abort(), []);

    // «Новий чат»: наступне повідомлення піде без thread_id. Збережений чат лишається в списку
    const clearHistory = useCallback(() => {
        abandonRun();
        setMessages([]);
        setThreadId(null);
    }, [abandonRun]);

    const openSavedChat = useCallback(async (chatId) => {
        abandonRun();
        setIsLoadingChat(true);
        try {
            const savedMessages = await fetchChatMessages(chatId);
            setMessages(savedMessages);
            setThreadId(chatId);
        } catch (error) {
            setChatsError(error.message);
        } finally {
            setIsLoadingChat(false);
        }
    }, [abandonRun]);

    const renameSavedChat = useCallback(async (chatId, title) => {
        await renameChat(chatId, title);
        await loadChats();
    }, [loadChats]);

    const deleteSavedChat = useCallback(async (chatId) => {
        await deleteChat(chatId);
        if (chatId === threadId) clearHistory();
        await loadChats();
    }, [threadId, clearHistory, loadChats]);

    // Відкрити чат і (за потреби) одразу надіслати запитання — для кнопок-підказок
    const openChat = useCallback((initialQuestion) => {
        setIsOpen(true);
        if (initialQuestion) {
            sendMessage(initialQuestion);
        }
    }, [sendMessage]);

    const value = useMemo(() => ({
        isOpen,
        messages,
        isResponding,
        status,
        openChat,
        closeChat: () => setIsOpen(false),
        toggleChat: () => setIsOpen((open) => !open),
        sendMessage,
        decidePurchase,
        stopResponding,
        clearHistory,
        // Збережені чати: лише для тих, хто увійшов
        isLoggedIn: Boolean(userId),
        savedChatsEnabled: SAVED_CHATS_ENABLED,
        activeChatId: threadId,
        chats,
        chatsError,
        isLoadingChat,
        loadChats,
        openSavedChat,
        renameSavedChat,
        deleteSavedChat,
    }), [
        isOpen, messages, isResponding, status, openChat, sendMessage, decidePurchase, stopResponding, clearHistory,
        userId, threadId, chats, chatsError, isLoadingChat, loadChats, openSavedChat, renameSavedChat,
        deleteSavedChat,
    ]);

    return <AiChatContext.Provider value={value}>{children}</AiChatContext.Provider>;
}
