# Shevchenko Railway — Frontend

Веб-інтерфейс системи продажу залізничних квитків: пошук поїздів між станціями, інтерактивна схема вагонів з вибором місць, кошик з таймером резервування, оформлення квитків, особистий кабінет пасажира та адміністративна панель для керування розкладом і складом поїздів.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![Ant Design](https://img.shields.io/badge/Ant_Design-5-0170FE?logo=antdesign&logoColor=white)
![React Router](https://img.shields.io/badge/React_Router-7-CA4245?logo=reactrouter&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-nginx-2496ED?logo=docker&logoColor=white)

> Бекенд (ASP.NET Core): [ShevchenkoRailwayBackEnd](https://github.com/daniilshevch/ShevchenkoRailwayBackEnd)

<!-- TODO: скріншоти (головна сторінка, результати пошуку, схема вагона, кошик, PDF-квиток, адмін-панель) -->

---

## Зміст

- [Можливості](#можливості)
- [Технології](#технології)
- [Сторінки та маршрути](#сторінки-та-маршрути)
- [Як це працює](#як-це-працює)
- [Запуск у Docker](#запуск-у-docker)
- [Локальний запуск](#локальний-запуск)
- [Конфігурація](#конфігурація)
- [Структура проєкту](#структура-проєкту)

---

## Можливості

### Для пасажирів
- **Пошук поїздів** між станціями на дату з перемиканням сусідніх дат (слайдер дат) і компактною формою повторного пошуку.
- **Картки рейсів**: час у дорозі, вільні місця й ціни за типами та класами вагонів, середня швидкість на спідометрі, розклад рейсу в модальному вікні.
- **Схема вагонів**: плацкарт, купе, СВ і сидячі вагони з вільними та зайнятими місцями саме на обраній ділянці маршруту, фільтр за типом і класом вагона, легенда та інформація про зручності вагона.
- **Кошик квитків**: обрані місця одразу тимчасово резервуються на сервері, кошик показує таймер до завершення резерву і загальну суму, зберігається між перезавантаженнями сторінки.
- **Оформлення**: дані пасажира для кожного квитка, додаткові послуги, купівля кількох квитків однією транзакцією, сторінка результату з каруселлю квитків.
- **Особистий кабінет**: активні, архівні квитки та квитки в процесі оформлення, згруповані за поїздками; детальна сторінка квитка; повернення; завантаження PDF; фото профілю.
- **Реєстрація і вхід** за логіном і паролем або **через Google**.

### Для адміністраторів
- Окремий вхід і власний макет панелі з боковим меню.
- Керування **маршрутами поїздів**, **рейсами** маршруту, **станціями** та **вагонами**.
- Сторінка рейсу: **зупинки** (розклад), **склад поїзда** (призначення вагонів) і **бронювання**.
- **Режим провідника**: пасажири рейсу, згруповані за станціями, з позначенням використаних квитків.

---

## Технології

| Призначення | Бібліотеки |
|---|---|
| UI | React 19, Ant Design 5, `@ant-design/icons`, `react-icons` |
| Маршрутизація | React Router 7 (`BrowserRouter`) |
| Збірка | Vite 7, ESLint |
| Дати | Day.js |
| Автентифікація | JWT (`jwt-decode`), Google OAuth через бекенд |
| Візуалізація | `react-d3-speedometer` |
| Розгортання | Docker (multi-stage build), nginx як вебсервер і reverse proxy до API |

---

## Сторінки та маршрути

### Публічна частина

| Шлях | Сторінка |
|---|---|
| `/` | Головна: форма пошуку, карусель, інформація про послуги |
| `/search-trips/:start/:end` | Результати пошуку поїздів |
| `/:train_race_id/:start/:end/carriages` | Схема вагонів рейсу та вибір місць |
| `/ticket-booking` | Оформлення квитків з кошика |
| `/ticket-booking-completion` | Результат купівлі |
| `/user-ticket-bookings/:status` | Квитки користувача за статусом |
| `/profile` | Профіль користувача |
| `/login`, `/register` | Вхід і реєстрація |

### Адміністративна панель (роль `Administrator`)

| Шлях | Сторінка |
|---|---|
| `/admin-login` | Вхід адміністратора |
| `/admin/dashboard` | Головна панелі |
| `/admin/train-routes-list` | Маршрути поїздів |
| `/admin/:train_route_id/train-races-list` | Рейси маршруту |
| `/admin/:train_race_id/info` | Рейс: зупинки, склад, бронювання |
| `/admin/stations-list` | Станції |
| `/admin/carriages-list` | Вагони |
| `/admin/carriage-assistant/:trainRaceId` | Режим провідника |

Доступ до `/admin/*` обмежує компонент `PrivateRoute`, який перевіряє роль з JWT; без потрібної ролі користувача перенаправлено на сторінку входу адміністратора.

---

## Як це працює

### Автентифікація
- Після входу JWT зберігається в `localStorage` і додається до запитів у заголовку `Authorization: Bearer`.
- Роль і термін дії токена читаються з JWT на клієнті (`UserAuthenticationService`).
- **Вхід через Google**: фронтенд перенаправляє на `…/Client-API/login-with-google?returnUrl=<поточна сторінка>`. Після входу бекенд повертає користувача назад і передає JWT короткоживучою cookie `temp_token`; компонент `GoogleAuthHandler` переносить токен у `localStorage` і видаляє cookie.

### Кошик і резервування місць
1. Клік на вільне місце викликає на сервері `Initialize-Ticket-Booking` — місце тимчасово резервується за користувачем.
2. Квиток потрапляє в кошик (`UserPotentialTicketCartSystem`, стан у `localStorage`), де `TicketTimer` показує час до завершення резерву.
3. На сторінці оформлення користувач вводить дані пасажирів, і всі квитки купуються однією транзакцією (`Complete-Multiple-Ticket-Bookings-As-Transaction`). PDF-квитки надходять на пошту.
4. Видалення квитка з кошика скасовує резерв на сервері; прострочені резерви сервер прибирає сам.

### Локалізація даних
API повертає технічні назви (станції, типи вагонів, статуси, коди поїздів), а словники з `SystemUtils/InterpreterMethodsAndDictionaries` перетворюють їх на українські назви для інтерфейсу.

---

## Запуск у Docker

Рекомендований спосіб — разом з бекендом і MySQL через `docker-compose.yml` у кореневій папці, де лежать обидва репозиторії (див. README бекенду):

```bash
docker compose up -d --build
```

Сайт: `http://localhost:50994`.

Як влаштований образ (`railwayfrontend/Dockerfile`):
- **збірка** на `node:22-alpine`: `npm ci` → `npm run build` з `VITE_SERVER_URL=/api`;
- **запуск** на `nginx:1.27-alpine`, конфігурація — `docker/nginx/default.conf.template`:
  - віддає зібрану SPA і для всіх невідомих шляхів повертає `index.html` (щоб працювали прямі посилання й оновлення сторінки);
  - проксує `/api/*` на бекенд (`BACKEND_URL`, за замовчуванням `http://backend:8080`) і передає `X-Forwarded-*` заголовки;
  - кешує статичні файли з `/assets/` на рік.

Завдяки проксуванню фронтенд і API працюють з одного origin, тому CORS у Docker не потрібен.

---

## Локальний запуск

**Потрібно:** Node.js 22+ і запущений бекенд (за замовчуванням `https://localhost:7230`).

```bash
cd railwayfrontend
npm install
npm run dev
```

Сайт: `http://localhost:50994`.

Інші команди:

```bash
npm run build     # продакшн-збірка в dist/
npm run preview   # перегляд зібраної версії
npm run lint      # перевірка ESLint
```

> Порт `50994` використовують і `npm run dev`, і Docker-контейнер, тому перед локальним запуском зупиніть контейнер: `docker compose stop frontend`.

---

## Конфігурація

| Параметр | Де | Опис |
|---|---|---|
| `VITE_SERVER_URL` | змінна середовища під час збірки | Адреса API. У Docker — `/api`; якщо не задана — `https://localhost:7230` |
| `BACKEND_URL` | змінна середовища контейнера | Куди nginx проксує `/api/*` (за замовчуванням `http://backend:8080`) |
| `EAGER_BOOKINGS_SEARCH_MODE` | `SystemUtils/ServerConnectionConfiguration/ProgramFunctioningConfiguration` | Завантажувати інформацію про місця одразу під час пошуку поїздів (`true`) чи окремим запитом (`false`) |
| `ALLOW_PAST_DATES_IN_TRIP_SEARCH` | `SystemUtils/ServerConnectionConfiguration/ProgramFunctioningConfiguration` | Дозволити минулі дати в календарі форми пошуку на головній (`true` — для тестування на історичних рейсах, `false` — лише сьогодні й майбутнє) |

Адреса API визначається в одному місці — `SystemUtils/ServerConnectionConfiguration/ConnectionConfiguration.js` (`SERVER_URL`).

---

## Структура проєкту

```
ShevchenkoRailwayFrontEnd/
└── railwayfrontend/
    ├── Dockerfile
    ├── docker/nginx/default.conf.template   # конфігурація nginx (SPA + проксі /api)
    ├── vite.config.js
    ├── SystemUtils/                         # спільна логіка
    │   ├── ServerConnectionConfiguration/   # адреса API, URL-и, режими роботи
    │   ├── UserAuthenticationService/       # JWT, вхід, вихід, Google
    │   ├── UserTicketCart/                  # кошик, таймер резерву, бронювання
    │   ├── PrivateRoutes/                   # захист маршрутів за роллю
    │   ├── LoginRequiredModal/
    │   └── InterpreterMethodsAndDictionaries/ # словники перекладу та форматування
    ├── DevelopmentHelpingTools/             # тестові дані та компоненти для розробки
    └── src/
        ├── main.jsx                         # точка входу і маршрути
        ├── GeneralWebsiteElements/          # загальний макет, навбар
        ├── HomePage/                        # головна сторінка і форма пошуку
        ├── TrainTripsSearchResults/
        │   ├── TrainRacesInfoSection/       # результати пошуку, картки рейсів
        │   └── CarriageAssignmentsInfoSection/ # схема вагонів, вибір місць
        ├── UserTicketManagement/
        │   ├── TicketBookingConfirmation/   # оформлення і результат купівлі
        │   └── TicketBookingList/           # квитки користувача
        ├── UserProfile/
        ├── RegistrationAndLogin/
        ├── TrainScheduleThroughStation/     # табло станції (у розробці)
        ├── AdminDashboard/
        └── AdminPanel/                      # сторінки адміністративної панелі
```

---

## Автор

**Daniil Shevchenko** — [@daniilshevch](https://github.com/daniilshevch)
