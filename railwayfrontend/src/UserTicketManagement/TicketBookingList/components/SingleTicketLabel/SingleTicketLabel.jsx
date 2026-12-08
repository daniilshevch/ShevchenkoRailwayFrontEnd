import React from "react";
import { UserOutlined } from "@ant-design/icons";
import {
    changeCarriageTypeIntoUkrainian
} from "../../../../../SystemUtils/InterpreterMethodsAndDictionaries/CarriagesDictionaries.js";
import "./SingleTicketLabel.css";

//January
// Квиток у вигляді «корінця»: зліва кольорова смужка з класом вагона, справа вагон, місце та пасажир.
// Кольори класів ті самі, що й раніше; повернений квиток — сірий.
const QUALITY_CLASS_MODIFIERS = { S: "s", A: "a", B: "b", C: "c" };

export default function SingleTicketLabel({ t, onClick }) {
    const isReturned = t.ticket_status === "Returned";
    const qualityModifier = isReturned ? "returned-ticket" : (QUALITY_CLASS_MODIFIERS[t.carriage_quality_class] ?? "default");

    const passengerFullName = [t.passenger_name, t.passenger_surname]
        .filter(Boolean)
        .join(" ");

    return (
        <button type="button" className={`stl-ticket stl-${qualityModifier}`} onClick={onClick}>
            <span className="stl-stub">
                <span className="stl-stub-label">Клас</span>
                <span className="stl-stub-class">{t.carriage_quality_class}</span>
            </span>
            <span className="stl-body">
                <span className="stl-seat">
                    Вагон <b>{t.carriage_position_in_squad}</b>
                    <span className="stl-dot" aria-hidden="true">·</span>
                    Місце <b>{t.place_in_carriage}</b>
                </span>
                <span className="stl-meta">
                    <span className="stl-type">{changeCarriageTypeIntoUkrainian(t.carriage_type)}</span>
                    {isReturned && <span className="stl-returned-badge">Повернено</span>}
                </span>
                {passengerFullName && (
                    <span className="stl-passenger">
                        <UserOutlined />
                        <span className="stl-passenger-name">{passengerFullName}</span>
                    </span>
                )}
            </span>
        </button>
    );
}
