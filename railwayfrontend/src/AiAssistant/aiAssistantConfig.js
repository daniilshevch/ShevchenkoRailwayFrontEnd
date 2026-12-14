// Чи показувати AI-помічника (кнопки в навбарі, блок на головній, віджет чату).
// Задається під час збірки через VITE_AI_ASSISTANT_ENABLED.
// За замовчуванням увімкнено; щоб приховати, задайте VITE_AI_ASSISTANT_ENABLED=false.
export const AI_ASSISTANT_ENABLED = import.meta.env.VITE_AI_ASSISTANT_ENABLED !== "false";

// Адреса сервісу AI-агента. У Docker — "/agent": той самий origin, nginx проксує на агента.
export const AGENT_URL = import.meta.env.VITE_AGENT_URL ?? "/agent";

// VITE_AI_AGENT_MOCK=true — відповідати заготовками без справжнього агента
// (наприклад, для демо інтерфейсу без ключа LLM).
export const AI_AGENT_MOCK = import.meta.env.VITE_AI_AGENT_MOCK === "true";
