// Адреса бекенду. Задається під час збірки через VITE_SERVER_URL (у Docker — "/api": той самий origin, nginx проксує запити на бекенд).
// Якщо змінна не задана — використовується локальна адреса для розробки.
export const SERVER_URL = import.meta.env.VITE_SERVER_URL ?? "https://localhost:7230";
