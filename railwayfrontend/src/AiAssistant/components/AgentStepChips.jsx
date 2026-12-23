// Кроки агента над відповіддю: кожен виклик інструмента — чип із двох рівнів.
//   Група (приходить з агента, TOOL_GROUPS в agent/tools.py): колір чипа + бейдж зліва.
//   Підгрупа (сам інструмент): іконка й підпис усередині — «Поїзди», «Розклад», «Склад»...
// Так пошук відрізняється від бронювання «здалеку» (колір), а пошук поїздів від пошуку
// розкладу — «зблизька» (іконка й підпис).
import {
    SearchOutlined,
    ClockCircleOutlined,
    AppstoreOutlined,
    CompassOutlined,
    IdcardOutlined,
    PushpinOutlined,
    BookOutlined,
    ToolOutlined,
    LoadingOutlined,
    CheckOutlined,
    CloseOutlined,
    PauseOutlined,
    ExportOutlined,
    CreditCardOutlined,
    HourglassOutlined,
} from '@ant-design/icons';

// В antd немає поїзда — проста власна іконка в тому ж стилі (1em, currentColor)
const TrainIcon = () => (
    <span className="anticon" role="img" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="5" y="3" width="14" height="13" rx="3" />
            <path d="M5 10h14M9 20l-2 2M15 20l2 2M8 16l-1 4h10l-1-4" />
            <circle cx="9" cy="13" r="0.6" fill="currentColor" />
            <circle cx="15" cy="13" r="0.6" fill="currentColor" />
        </svg>
    </span>
);

// Глобальні групи: колір задається в CSS класом is-group-<назва>
const GROUPS = {
    search: { icon: SearchOutlined, label: "Пошук" },
    navigation: { icon: CompassOutlined, label: "Навігація" },
    booking: { icon: IdcardOutlined, label: "Бронювання" },
    info: { icon: BookOutlined, label: "Довідка" },
    other: { icon: ToolOutlined, label: "Інструмент" },
};

const formatDate = (isoDate) => {
    const date = new Date(`${isoDate}T00:00:00`);
    return Number.isNaN(date.getTime())
        ? isoDate
        : date.toLocaleDateString("uk-UA", { day: "numeric", month: "long" });
};

// Підгрупи = інструменти: іконка, підпис і деталі виклику. Новий інструмент — новий запис тут.
const TOOLS = {
    search_trains: {
        icon: TrainIcon,
        label: "Поїзди",
        detail: (args) => `${args.from_station} → ${args.to_station} · ${formatDate(args.departure_date)}`,
    },
    get_train_schedule: {
        icon: ClockCircleOutlined,
        label: "Розклад",
        detail: (args) => `${args.train_number} · ${args.from_station} → ${args.to_station}`,
    },
    reserve_seat: {
        icon: PushpinOutlined,
        label: "Бронь місця",
        detail: (args) => [
            args.train_number,
            args.count > 1 && `${args.count} місця`, // count — до 4, тож завжди «місця»
            args.same_compartment && "в одному купе",
            args.carriage_number && `вагон ${args.carriage_number}`,
            args.place && `місце ${args.place}`,
            args.carriage_type,
            args.carriage_class && `клас ${args.carriage_class}`,
            args.berth,
        ].filter(Boolean).join(" · "),
    },
    purchase_tickets: {
        icon: CreditCardOutlined,
        label: "Купівля",
        detail: (args) => [
            args.train_number,
            args.seats?.length > 0
                ? args.seats.map((seat) => `вагон ${seat.carriage_number}, місце ${seat.place}`).join("; ")
                : "усі заброньовані",
        ].filter(Boolean).join(" · "),
    },
    navigate_to: {
        icon: ExportOutlined,
        label: "Перехід",
        detail: (args) => ({
            home: "головна",
            search_results: `пошук ${args.from_station ?? ""} → ${args.to_station ?? ""}`,
            carriages: ["вагони", args.train_number, args.carriage_type].filter(Boolean).join(" "),
            cart: "кошик",
            my_tickets: args.tickets === "архів" ? "мої квитки · архів" : "мої квитки",
            profile: "профіль",
        })[args.page] ?? args.page,
    },
    get_train_carriages: {
        icon: AppstoreOutlined,
        label: "Склад",
        detail: (args) => `${args.train_number} · ${args.from_station} → ${args.to_station}`,
    },
};

const STATUS = {
    running: { icon: <LoadingOutlined />, title: "виконується" },
    done: { icon: <CheckOutlined />, title: "готово" },
    error: { icon: <CloseOutlined />, title: "помилка" },
    waiting: { icon: <HourglassOutlined />, title: "чекає на ваше рішення" },
    stopped: { icon: <PauseOutlined />, title: "зупинено" },
};

const AgentStepChip = ({ step }) => {
    const groupKey = step.group in GROUPS ? step.group : "other";
    const group = GROUPS[groupKey];
    const tool = TOOLS[step.tool] ?? { icon: ToolOutlined, label: step.tool, detail: () => "" };
    const GroupIcon = group.icon;
    const ToolIcon = tool.icon;
    const detail = tool.detail(step.args ?? {});
    const status = STATUS[step.status] ?? STATUS.done;
    return (
        <li
            className={`ai-step-chip is-group-${groupKey} is-${step.status}`}
            title={`${group.label} · ${tool.label}${detail ? `: ${detail}` : ""} — ${status.title}`}
        >
            <span className="ai-step-chip-group">
                <GroupIcon aria-hidden="true" />
                {group.label}
            </span>
            <span className="ai-step-chip-body">
                <span className="ai-step-chip-tool-icon"><ToolIcon /></span>
                <span className="ai-step-chip-title">{tool.label}</span>
                {detail && <span className="ai-step-chip-detail">{detail}</span>}
                <span className="ai-step-chip-status" aria-label={status.title}>{status.icon}</span>
            </span>
        </li>
    );
};

const AgentStepChips = ({ steps }) => (
    <ul className="ai-step-chips" aria-label="Що зробив помічник">
        {steps.map((step) => <AgentStepChip key={step.id} step={step} />)}
    </ul>
);

export default AgentStepChips;
