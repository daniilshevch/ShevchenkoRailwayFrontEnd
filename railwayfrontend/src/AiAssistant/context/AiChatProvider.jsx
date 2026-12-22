import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AiChatContext } from './AiChatContext.js';
import { AI_AGENT_MOCK } from '../aiAssistantConfig.js';
import {
    streamAgentReply as streamRealAgentReply,
    fetchChats,
    fetchChatMessages,
    renameChat,
    deleteChat,
} from '../services/agentService.js';
import { addReservedTicket } from '../services/cartBridge.js';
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

// Розмова з цієї вкладки — лише якщо вона того самого користувача, що й зараз
const loadSession = (userId) => {
    if (sessionStorage.getItem(OWNER_STORAGE_KEY) !== ownerOf(userId)) {
        return { messages: [], threadId: null };
    }
    try {
        return {
            messages: JSON.parse(sessionStorage.getItem(HISTORY_STORAGE_KEY)) ?? [],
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

    // Інший користувач (вхід, вихід, інший акаунт) — анонімний чат не переходить в акаунт,
    // а чат акаунта не лишається після виходу: починаємо з чистого аркуша
    useEffect(() => {
        const owner = ownerOf(userId);
        if (sessionOwnerRef.current !== owner) {
            sessionOwnerRef.current = owner;
            abortControllerRef.current?.abort();
            setMessages([]);
            setThreadId(null);
        }
        setChats(null);
        if (userId) loadChats();
    }, [userId, loadChats]);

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

    const sendMessage = useCallback(async (text) => {
        const content = text.trim();
        if (!content || isResponding) return;

        const userMessage = { id: createId(), role: "user", content };
        const assistantId = createId();
        const history = [...messages, userMessage];

        setMessages([...history, { id: assistantId, role: "assistant", content: "", trains: null, pending: true }]);
        setIsOpen(true);
        setIsResponding(true);

        const abortController = new AbortController();
        abortControllerRef.current = abortController;

        // Картки приходять, щойно інструмент відпрацював, — ще до тексту моделі. Якби малювати
        // їх одразу, текст, що з'являється пізніше, зсував би їх униз. Тому порядок у відповіді:
        // чипи кроків (одразу) -> текст (по словах) -> картки (разом, коли відповідь завершилась)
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
                    if (event.type === "thread") {
                        setThreadId(event.threadId);
                    } else if (event.type === "tool_start") {
                        // Крок агента лишається в повідомленні: під відповіддю видно, що він робив
                        setStatus(null);
                        updateMessage(assistantId, (message) => ({
                            ...message,
                            steps: [...(message.steps ?? []), { ...event.step, status: "running" }],
                        }));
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
                    } else {
                        // Дії, які мають статися саме зараз, не чекають на текст: бронь — у кошик,
                        // сторінка — відкривається. Відкладається лише малювання картки в чаті
                        if (event.type === "reservation") {
                            addReservedTicket(event.reservation.ticket);
                        } else if (event.type === "navigate") {
                            openSitePage(navigate, event.navigation);
                            if (window.matchMedia("(max-width: 600px)").matches) setIsOpen(false);
                        }
                        bufferedCards.push(event);
                        updateMessage(assistantId, (message) =>
                            message.cardsPending ? message : { ...message, cardsPending: true });
                    }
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
            setStatus(null);
            setIsResponding(false);
            abortControllerRef.current = null;
            // новий чат з'явився в списку, а цей піднявся нагору
            loadChats();
        }
    }, [isResponding, messages, pathname, search, navigate, threadId, loadChats]);

    const stopResponding = useCallback(() => abortControllerRef.current?.abort(), []);

    // «Новий чат»: наступне повідомлення піде без thread_id. Збережений чат лишається в списку
    const clearHistory = useCallback(() => {
        abortControllerRef.current?.abort();
        setMessages([]);
        setThreadId(null);
    }, []);

    const openSavedChat = useCallback(async (chatId) => {
        abortControllerRef.current?.abort();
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
    }, []);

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
        isOpen, messages, isResponding, status, openChat, sendMessage, stopResponding, clearHistory,
        userId, threadId, chats, chatsError, isLoadingChat, loadChats, openSavedChat, renameSavedChat,
        deleteSavedChat,
    ]);

    return <AiChatContext.Provider value={value}>{children}</AiChatContext.Provider>;
}
