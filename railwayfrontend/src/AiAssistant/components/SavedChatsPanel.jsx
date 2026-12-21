// Список збережених чатів користувача (замість повідомлень, поки відкритий):
// відкрити, перейменувати, видалити, почати новий. Лише для тих, хто увійшов.
import { useState } from 'react';
import {
    PlusOutlined,
    EditOutlined,
    DeleteOutlined,
    CheckOutlined,
    CloseOutlined,
    LoadingOutlined,
    MessageOutlined,
} from '@ant-design/icons';
import './SavedChatsPanel.css';

const formatUpdatedAt = (value) => {
    const date = new Date(value);
    const isToday = date.toDateString() === new Date().toDateString();
    return isToday
        ? date.toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" })
        : date.toLocaleDateString("uk-UA", { day: "numeric", month: "short", year: "numeric" });
};

function ChatRow({ chat, isActive, onOpen, onRename, onDelete }) {
    const [mode, setMode] = useState("view"); // view | rename | delete
    const [title, setTitle] = useState(chat.title);
    const [isBusy, setIsBusy] = useState(false);

    const run = async (action) => {
        setIsBusy(true);
        try {
            await action();
            setMode("view");
        } finally {
            setIsBusy(false);
        }
    };

    const saveTitle = (event) => {
        event.preventDefault();
        const trimmed = title.trim();
        if (!trimmed || trimmed === chat.title) {
            setTitle(chat.title);
            setMode("view");
            return;
        }
        run(() => onRename(chat.id, trimmed));
    };

    if (mode === "rename") {
        return (
            <li className="ai-saved-chat is-editing">
                <form className="ai-saved-chat-rename" onSubmit={saveTitle}>
                    <input
                        autoFocus
                        value={title}
                        maxLength={120}
                        onChange={(event) => setTitle(event.target.value)}
                        onKeyDown={(event) => {
                            if (event.key === "Escape") {
                                setTitle(chat.title);
                                setMode("view");
                            }
                        }}
                        aria-label="Нова назва чату"
                    />
                    <button type="submit" className="ai-saved-chat-action" disabled={isBusy} aria-label="Зберегти назву">
                        {isBusy ? <LoadingOutlined /> : <CheckOutlined />}
                    </button>
                    <button type="button" className="ai-saved-chat-action" onClick={() => { setTitle(chat.title); setMode("view"); }} aria-label="Скасувати">
                        <CloseOutlined />
                    </button>
                </form>
            </li>
        );
    }

    if (mode === "delete") {
        return (
            <li className="ai-saved-chat is-confirming">
                <span className="ai-saved-chat-confirm">Видалити «{chat.title}»?</span>
                <button type="button" className="ai-saved-chat-confirm-button is-danger" disabled={isBusy} onClick={() => run(() => onDelete(chat.id))}>
                    {isBusy ? <LoadingOutlined /> : "Видалити"}
                </button>
                <button type="button" className="ai-saved-chat-confirm-button" disabled={isBusy} onClick={() => setMode("view")}>
                    Ні
                </button>
            </li>
        );
    }

    return (
        <li className={`ai-saved-chat${isActive ? " is-active" : ""}`}>
            <button type="button" className="ai-saved-chat-open" onClick={() => onOpen(chat.id)} aria-current={isActive || undefined}>
                <span className="ai-saved-chat-title">{chat.title}</span>
                <span className="ai-saved-chat-date">{formatUpdatedAt(chat.updatedAt)}</span>
            </button>
            <button type="button" className="ai-saved-chat-action" onClick={() => setMode("rename")} aria-label={`Перейменувати «${chat.title}»`} title="Перейменувати">
                <EditOutlined />
            </button>
            <button type="button" className="ai-saved-chat-action" onClick={() => setMode("delete")} aria-label={`Видалити «${chat.title}»`} title="Видалити">
                <DeleteOutlined />
            </button>
        </li>
    );
}

function SavedChatsPanel({ chats, error, activeChatId, onOpen, onNewChat, onRename, onDelete }) {
    return (
        <div className="ai-saved-chats">
            <div className="ai-saved-chats-header">
                <strong>Ваші чати</strong>
                <button type="button" className="ai-saved-chats-new" onClick={onNewChat}>
                    <PlusOutlined aria-hidden="true" /> Новий чат
                </button>
            </div>
            {error && <p className="ai-saved-chats-error">Не вдалося завантажити чати: {error}</p>}
            {chats === null && !error && (
                <p className="ai-saved-chats-empty"><LoadingOutlined /> Завантаження…</p>
            )}
            {chats?.length === 0 && (
                <p className="ai-saved-chats-empty">
                    <MessageOutlined aria-hidden="true" /> Збережених чатів поки немає. Почніть розмову — вона з'явиться тут.
                </p>
            )}
            {chats?.length > 0 && (
                <ul className="ai-saved-chats-list">
                    {chats.map((chat) => (
                        <ChatRow
                            key={`${chat.id}:${chat.title}`}
                            chat={chat}
                            isActive={chat.id === activeChatId}
                            onOpen={onOpen}
                            onRename={onRename}
                            onDelete={onDelete}
                        />
                    ))}
                </ul>
            )}
        </div>
    );
}

export default SavedChatsPanel;
