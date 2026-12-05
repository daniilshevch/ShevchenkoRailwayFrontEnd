// Чи показувати AI-помічника (кнопки в навбарі, блок на головній, віджет чату).
// Задається під час збірки через VITE_AI_ASSISTANT_ENABLED.
// За замовчуванням увімкнено; щоб приховати, задайте VITE_AI_ASSISTANT_ENABLED=false.
export const AI_ASSISTANT_ENABLED = import.meta.env.VITE_AI_ASSISTANT_ENABLED !== "false";
