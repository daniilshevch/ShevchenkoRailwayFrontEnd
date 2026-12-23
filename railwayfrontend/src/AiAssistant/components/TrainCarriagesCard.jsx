// Компактна картка складу поїзда в чаті (artifact інструмента get_train_carriages).
// Як сторінка вагонів сайту, але стисло: рядок на вагон (клас, номер, тип, зручності,
// вільні місця, ціна); клік по вагону відкриває мініатюрну схему місць.
// Фільтр за типом вагона — чипи над списком; кнопка внизу веде на справжню сторінку вагонів,
// де місце можна обрати й покласти в кошик.
// Кнопка «Оновити» в шапці бере свіжий склад з агента (без LLM); після броні агентом
// (подія cartChangedExternally) картка оновлюється сама — заброньовані місця стають зайнятими.
import { useCallback, useEffect, useRef, useState } from 'react';
import { FaSnowflake } from 'react-icons/fa';
import { IoWifi } from 'react-icons/io5';
import { FaShower } from 'react-icons/fa6';
import { GrCafeteria } from 'react-icons/gr';
import { TbDisabled } from 'react-icons/tb';
import { DownOutlined, ReloadOutlined, RightOutlined } from '@ant-design/icons';
import { changeCarriageTypeIntoUkrainian } from '../../../SystemUtils/InterpreterMethodsAndDictionaries/CarriagesDictionaries.js';
import { CART_CHANGED_EXTERNALLY_EVENT } from '../../../SystemUtils/UserTicketCart/TicketManagementService/TicketBookingProcessingService.js';
import { fetchComposition } from '../services/agentService.js';
import { getLastExternalCartChange } from '../services/cartBridge.js';
import './TrainCarriagesCard.css';

const classModifier = (qualityClass) =>
    ["S", "A", "B", "C"].includes(qualityClass) ? qualityClass.toLowerCase() : "default";

// ті самі іконки й кольори, що й у CarriageInfoPanel на сторінці вагонів
const AMENITIES = {
    air_conditioning: { icon: FaSnowflake, title: "Кондиціонер", color: "cornflowerblue" },
    wifi: { icon: IoWifi, title: "Wi-Fi", color: "seagreen" },
    shower: { icon: FaShower, title: "Душ", color: "#00bcd4" },
    food: { icon: GrCafeteria, title: "Харчування з вагона-ресторану", color: "darkorange" },
    inclusive: { icon: TbDisabled, title: "Інклюзивний вагон", color: "seagreen" },
};

const TYPE_ORDER = ["SV", "Coupe", "Platskart"];

const formatDate = (iso) => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleDateString("uk-UA", { weekday: "long", day: "numeric", month: "long" });
};

const formatTime = (iso) => iso?.slice(11, 16) ?? "";

const placesText = (count) => {
    const lastTwo = count % 100;
    const last = count % 10;
    if (last === 1 && lastTwo !== 11) return `${count} місце`;
    if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return `${count} місця`;
    return `${count} місць`;
};

// Купе й плацкарт: у купе по 4 місця, у плацкарті ще 2 бокові (53-2i, 54-2i), у СВ — по 2.
// У кожному купе зверху парні (верхні полиці), знизу непарні (нижні).
const compartmentsOf = (carriage) => {
    const { carriageType, total } = carriage;
    const range = (from, to) => Array.from({ length: Math.max(to - from + 1, 0) }, (_, i) => from + i);
    if (carriageType === "SV") {
        const places = range(1, total);
        return Array.from({ length: Math.ceil(places.length / 2) }, (_, i) => ({
            upper: [],
            lower: places.slice(2 * i, 2 * i + 2),
            side: [],
        }));
    }
    const isPlatskart = carriageType === "Platskart" && total === 54;
    const mainCount = isPlatskart ? 36 : total;
    return Array.from({ length: Math.ceil(mainCount / 4) }, (_, i) => {
        const block = range(4 * i + 1, Math.min(4 * i + 4, mainCount));
        return {
            upper: block.filter((n) => n % 2 === 0),
            lower: block.filter((n) => n % 2 === 1),
            side: isPlatskart ? [53 - 2 * i, 54 - 2 * i] : [],
        };
    });
};

const Seat = ({ number, occupied }) => (
    <span
        className={`ai-seat${occupied.has(number) ? " is-taken" : ""}`}
        title={`Місце ${number}${occupied.has(number) ? " — зайняте" : ""}`}
    >
        {number}
    </span>
);

const SeatMap = ({ carriage }) => {
    const occupied = new Set(carriage.occupied);
    const compartments = compartmentsOf(carriage);
    return (
        <div
            className="ai-seat-map"
            aria-label={`Схема місць вагона ${carriage.number}`}
            // скільки купе в ряд: усі (широкий чат) або половина (вузький) — див. CSS
            style={{ "--compartments": compartments.length, "--half": Math.ceil(compartments.length / 2) }}
        >
            {compartments.map((compartment, index) => (
                <div key={index} className="ai-seat-compartment">
                    {compartment.upper.length > 0 && (
                        <div className="ai-seat-row">
                            {compartment.upper.map((n) => <Seat key={n} number={n} occupied={occupied} />)}
                        </div>
                    )}
                    <div className="ai-seat-row">
                        {compartment.lower.map((n) => <Seat key={n} number={n} occupied={occupied} />)}
                    </div>
                    {compartment.side.length > 0 && (
                        <div className="ai-seat-row is-side">
                            {compartment.side.map((n) => <Seat key={n} number={n} occupied={occupied} />)}
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
};

const CarriageRow = ({ carriage, isOpen, onToggle }) => {
    const qualityClass = classModifier(carriage.carriageClass);
    const isFull = carriage.free === 0;
    return (
        <li className={`ai-wagon${isOpen ? " is-open" : ""}${isFull ? " is-full" : ""} is-class-${qualityClass}`}>
            <button type="button" className="ai-wagon-row" onClick={onToggle} aria-expanded={isOpen}>
                <span className="ai-wagon-class" title={`Клас вагона ${carriage.carriageClass ?? "—"}`}>
                    {carriage.carriageClass ?? "–"}
                </span>
                <span className="ai-wagon-name">
                    <b>№{carriage.number}</b> {changeCarriageTypeIntoUkrainian(carriage.carriageType)}
                </span>
                <span className="ai-wagon-amenities">
                    {carriage.amenities.map((key) => {
                        const amenity = AMENITIES[key];
                        if (!amenity) return null;
                        const Icon = amenity.icon;
                        return (
                            <span key={key} title={amenity.title} style={{ color: amenity.color }}>
                                <Icon />
                            </span>
                        );
                    })}
                </span>
                <span className={`ai-wagon-free${isFull ? " is-full" : ""}`}>
                    {carriage.free}/{carriage.total}
                </span>
                <span className="ai-wagon-price">{carriage.price} ₴</span>
                <span className="ai-wagon-chevron">{isOpen ? <DownOutlined /> : <RightOutlined />}</span>
            </button>
            {isOpen && <SeatMap carriage={carriage} />}
        </li>
    );
};

// Свіжий склад з агента: ручне оновлення й автоматичне після броні; відповідь, що запізнилася
// (новіший запит уже пішов), відкидається
const useFreshComposition = (initial) => {
    const [fresh, setFresh] = useState(null);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [hasError, setHasError] = useState(false);
    const lastRequest = useRef(null);
    const { trainRaceId, tripFromId, tripToId } = initial;

    const refresh = useCallback(async () => {
        lastRequest.current?.abort();
        const controller = new AbortController();
        lastRequest.current = controller;
        setIsRefreshing(true);
        try {
            const composition = await fetchComposition({ trainRaceId, tripFromId, tripToId }, controller.signal);
            if (lastRequest.current !== controller) return;
            setFresh(composition);
            setHasError(false);
        } catch (error) {
            if (controller.signal.aborted) return;
            console.error("Не вдалося оновити склад поїзда:", error);
            setHasError(true);
        } finally {
            if (lastRequest.current === controller) setIsRefreshing(false);
        }
    }, [trainRaceId, tripFromId, tripToId]);

    // Бронь прийшла в тій самій відповіді, що й склад, але раніше, ніж картка почала слухати
    const { receivedAt } = initial;
    useEffect(() => {
        if (receivedAt && getLastExternalCartChange() >= receivedAt) refresh();
    }, [receivedAt, refresh]);

    useEffect(() => {
        const handleCartChange = (event) => {
            if (!event.detail?.namesOnly) refresh(); // змінилися лише імена пасажирів — місця ті самі
        };
        window.addEventListener(CART_CHANGED_EXTERNALLY_EVENT, handleCartChange);
        return () => {
            window.removeEventListener(CART_CHANGED_EXTERNALLY_EVENT, handleCartChange);
            lastRequest.current?.abort();
        };
    }, [refresh]);

    return { composition: fresh ?? initial, refresh, isRefreshing, hasError };
};

const TrainCarriagesCard = ({ composition: initialComposition, onOpenCarriages }) => {
    const [typeFilter, setTypeFilter] = useState(null);
    const [openNumbers, setOpenNumbers] = useState(() => new Set());
    const { composition, refresh, isRefreshing, hasError } = useFreshComposition(initialComposition);
    const { carriages, trainClass } = composition;

    // підсумок за типами вагонів: вільні місця й мінімальна ціна
    const types = TYPE_ORDER
        .map((type) => {
            const ofType = carriages.filter((carriage) => carriage.carriageType === type);
            if (ofType.length === 0) return null;
            return {
                type,
                free: ofType.reduce((sum, carriage) => sum + carriage.free, 0),
                priceFrom: Math.min(...ofType.map((carriage) => carriage.price)),
            };
        })
        .filter(Boolean);
    const visible = typeFilter ? carriages.filter((carriage) => carriage.carriageType === typeFilter) : carriages;
    const freeTotal = carriages.reduce((sum, carriage) => sum + carriage.free, 0);

    const toggle = (number) => setOpenNumbers((current) => {
        const next = new Set(current);
        if (next.has(number)) next.delete(number);
        else next.add(number);
        return next;
    });

    return (
        <div className={`ai-carriages-card is-class-${classModifier(trainClass)}`}>
            <div className="ai-train-card-header">
                <div className="ai-train-ribbon">
                    <span className="ai-train-number">{composition.trainNumber}</span>
                    {trainClass && (
                        <span className={`ai-train-class is-${classModifier(trainClass)}`} title={`Клас поїзда ${trainClass}`}>
                            {trainClass}
                        </span>
                    )}
                    <span className="ai-carriages-label">Склад поїзда</span>
                </div>
                <button
                    type="button"
                    className={`ai-carriages-refresh${hasError ? " is-error" : ""}`}
                    onClick={refresh}
                    disabled={isRefreshing}
                    title={hasError ? "Не вдалося оновити — спробуйте ще раз" : "Оновити вільні місця"}
                    aria-label="Оновити вільні місця"
                >
                    <ReloadOutlined spin={isRefreshing} />
                    {hasError ? "Помилка" : "Оновити дані"}
                </button>
            </div>

            <div className="ai-carriages-title">
                {composition.tripFrom} <span>→</span> {composition.tripTo}
            </div>
            <div className="ai-carriages-meta">
                <span>{formatDate(composition.departure)}</span>
                <span>{formatTime(composition.departure)} → {formatTime(composition.arrival)}</span>
                <span>{carriages.length} ваг. · вільно {placesText(freeTotal)}</span>
            </div>

            {types.length > 1 && (
                <div className="ai-carriages-filter">
                    {types.map(({ type, free, priceFrom }) => (
                        <button
                            key={type}
                            type="button"
                            className={`ai-carriages-chip${typeFilter === type ? " is-active" : ""}`}
                            onClick={() => setTypeFilter((current) => (current === type ? null : type))}
                        >
                            {changeCarriageTypeIntoUkrainian(type)} · вільно {free} · від {priceFrom} ₴
                        </button>
                    ))}
                </div>
            )}

            <ul className="ai-carriages-list">
                {visible.map((carriage) => (
                    <CarriageRow
                        key={carriage.number}
                        carriage={carriage}
                        isOpen={openNumbers.has(carriage.number)}
                        onToggle={() => toggle(carriage.number)}
                    />
                ))}
            </ul>

            <div className="ai-carriages-footer">
                <span className="ai-carriages-legend">
                    <span className="ai-seat is-legend" /> вільне
                    <span className="ai-seat is-taken is-legend" /> зайняте
                    <span className="ai-carriages-hint">зверху — верхні полиці</span>
                </span>
                <button type="button" className="ai-carriages-open" onClick={() => onOpenCarriages(composition, typeFilter)}>
                    Обрати місце на сайті →
                </button>
            </div>
        </div>
    );
};

export default TrainCarriagesCard;
