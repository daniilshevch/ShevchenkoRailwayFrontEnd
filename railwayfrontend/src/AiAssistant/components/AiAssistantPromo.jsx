import { RobotOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { useAiChat } from '../context/AiChatContext.js';
import { AI_CHAT_SUGGESTIONS } from '../aiChatSuggestions.js';
import './AiAssistantPromo.css';

// Блок на головній: показує, що вміє помічник, і відкриває чат з готовим запитанням
function AiAssistantPromo() {
    const { openChat } = useAiChat();

    return (
        <section className="ai-promo-section" aria-labelledby="ai-promo-title">
            <div className="ai-promo-card">
                <div className="ai-promo-text">
                    <span className="ai-promo-badge"><RobotOutlined /> Новинка · AI-помічник</span>
                    <h2 id="ai-promo-title" className="ai-promo-title">Не знаєте, який поїзд обрати?</h2>
                    <p className="ai-promo-subtitle">
                        Запитайте помічника звичайними словами: він знайде рейси, підкаже з місцями
                        та пояснить, як повернути квиток.
                    </p>
                    <button type="button" className="ai-promo-open" onClick={() => openChat()}>
                        Відкрити чат <ArrowRightOutlined />
                    </button>
                </div>

                <div className="ai-promo-questions">
                    <span className="ai-promo-questions-label">Спробуйте запитати</span>
                    {AI_CHAT_SUGGESTIONS.map((suggestion) => (
                        <button key={suggestion} type="button" className="ai-promo-question" onClick={() => openChat(suggestion)}>
                            <span>«{suggestion}»</span>
                            <ArrowRightOutlined />
                        </button>
                    ))}
                </div>
            </div>
        </section>
    );
}

export default AiAssistantPromo;
