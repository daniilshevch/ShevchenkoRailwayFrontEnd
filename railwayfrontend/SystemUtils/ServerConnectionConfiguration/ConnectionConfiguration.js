// Адреса бекенду. Задається під час збірки через VITE_SERVER_URL (у Docker — порожній рядок, тобто той самий origin через nginx-проксі).
// Якщо змінна не задана — використовується локальна адреса для розробки.
export const SERVER_URL = import.meta.env.VITE_SERVER_URL ?? "https://localhost:7230";
