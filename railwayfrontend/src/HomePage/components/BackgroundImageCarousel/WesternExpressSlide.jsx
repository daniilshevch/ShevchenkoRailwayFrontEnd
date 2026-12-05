import './WesternExpressSlide.css';

// Слайд-новина «Західний Експрес»: фото Львівської (зліва) та Одеської (справа) опер,
// по центру — фото вагонів. Під фото — векторне небо та силуети міст (SVG), що проглядають між ними.
// Фото опер — з Wikimedia Commons; авторство — у westernExpressPhotoCredits.js (виводиться у футері).

const LvivSkyline = () => (
    <g className="we-skyline we-lviv" transform="translate(-20 76) scale(0.9)">
        {/* Собор Святого Юра */}
        <rect x="40" y="640" width="170" height="120" />
        <rect x="95" y="560" width="60" height="80" />
        <path d="M95 560 Q125 500 155 560 Z" />
        <rect x="122" y="470" width="6" height="40" />
        <rect x="114" y="482" width="22" height="5" />
        <path d="M45 640 Q65 600 85 640 Z" />
        <path d="M165 640 Q185 600 205 640 Z" />

        {/* Арсенал: фортечна стіна з зубцями */}
        <path d="M215 760 V660 h12 v-14 h12 v14 h12 v-14 h12 v14 h12 v-14 h12 v14 h12 v-14 h12 v14 h4 V760 Z" />
        <rect x="236" y="600" width="38" height="60" />
        <path d="M232 600 h46 l-23 -28 Z" />

        {/* Ратуша */}
        <rect x="300" y="600" width="110" height="160" />
        <rect x="330" y="420" width="50" height="180" />
        <rect x="338" y="360" width="34" height="60" />
        <path d="M334 360 Q355 315 376 360 Z" />
        <rect x="352" y="300" width="6" height="38" />
        <circle cx="355" cy="455" r="13" className="we-window" />

        {/* Вежа Корнякта */}
        <rect x="430" y="470" width="44" height="290" />
        <rect x="425" y="460" width="54" height="12" />
        <rect x="436" y="420" width="32" height="40" />
        <path d="M432 420 Q452 380 472 420 Z" />
        <rect x="450" y="360" width="4" height="34" />

        {/* Оперний театр */}
        <rect x="500" y="630" width="290" height="130" />
        <rect x="575" y="575" width="140" height="55" />
        <path d="M565 575 L645 530 L725 575 Z" />
        <path d="M600 530 Q645 470 690 530 Z" />
        {/* Скульптура «Слава» з крилами */}
        <path d="M640 470 h10 v-26 l16 -18 l-12 22 v4 l-6 -30 l-6 30 v-4 l-12 -22 l16 18 Z" />
        <path d="M505 630 Q520 600 535 630 Z" />
        <path d="M755 630 Q770 600 785 630 Z" />
        {[530, 560, 600, 630, 660, 690, 730, 760].map((x) => (
            <path key={x} d={`M${x} 760 v-55 q8 -12 16 0 v55 Z`} className="we-window" />
        ))}
    </g>
);

const OdesaSkyline = () => (
    <g className="we-skyline we-odesa" transform="translate(240 76) scale(0.9)">
        {/* Оперний театр: заокруглений корпус і центральний купол */}
        <path d="M820 760 V650 Q820 615 860 612 H1060 Q1100 615 1100 650 V760 Z" />
        <ellipse cx="960" cy="612" rx="78" ry="58" />
        <rect x="948" y="532" width="24" height="26" />
        <path d="M944 532 Q960 505 976 532 Z" />
        <path d="M826 650 Q846 600 866 650 Z" />
        <path d="M1054 650 Q1074 600 1094 650 Z" />
        {/* Скульптурна група над входом */}
        <path d="M915 612 l10 -30 l8 14 l8 -22 l8 22 l8 -14 l10 30 Z" />
        {[845, 880, 915, 1000, 1035, 1070].map((x) => (
            <path key={x} d={`M${x} 760 v-48 q8 -12 16 0 v48 Z`} className="we-window" />
        ))}

        {/* Потьомкінські сходи з пам'ятником Дюку нагорі */}
        {Array.from({ length: 9 }, (_, step) => {
            const y = 760 - step * 14;
            const inset = step * 9;
            return <rect key={step} x={1130 + inset} y={y - 10} width={190 - inset * 2} height="10" />;
        })}
        <rect x="1218" y="610" width="14" height="28" />
        <path d="M1220 610 v-24 h4 v-8 h4 v8 h2 v24 Z" />

        {/* Воронцовський маяк */}
        <path d="M1380 760 L1388 500 H1408 L1416 760 Z" />
        <rect x="1384" y="478" width="28" height="22" className="we-lighthouse-lamp" />
        <path d="M1380 478 L1398 456 L1416 478 Z" />
        <rect x="1330" y="752" width="160" height="8" />

        {/* Хвилі біля маяка */}
        <path d="M1300 790 q15 -8 30 0 t30 0 t30 0 t30 0 t30 0 t30 0" className="we-wave" />
        <path d="M1320 810 q15 -8 30 0 t30 0 t30 0 t30 0 t30 0" className="we-wave" />
    </g>
);

function WesternExpressSlide() {
    return (
        <div className="we-slide">
            <svg className="we-scene" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
                <defs>
                    <linearGradient id="we-sky" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#071330" />
                        <stop offset="0.35" stopColor="#1d3c78" />
                        <stop offset="0.68" stopColor="#c8743f" />
                        <stop offset="1" stopColor="#f6c56b" />
                    </linearGradient>
                    <radialGradient id="we-sun" cx="0.5" cy="0.86" r="0.4">
                        <stop offset="0" stopColor="#ffe3a0" stopOpacity="0.95" />
                        <stop offset="0.4" stopColor="#ffb766" stopOpacity="0.45" />
                        <stop offset="1" stopColor="#ffb766" stopOpacity="0" />
                    </radialGradient>
                </defs>

                <rect width="1600" height="900" fill="url(#we-sky)" />
                <rect width="1600" height="900" fill="url(#we-sun)" />

                {[[120, 80], [260, 150], [420, 60], [610, 120], [980, 90], [1150, 160], [1320, 70], [1480, 130], [760, 40], [1530, 220]].map(([x, y]) => (
                    <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" className="we-star" />
                ))}

                <LvivSkyline />
                <OdesaSkyline />

                <rect y="760" width="1600" height="140" className="we-ground" />
            </svg>

            <img src="/background_images/western-express-lviv.jpg" alt="" className="we-city-photo we-city-photo-lviv" />
            <img src="/background_images/western-express-odesa.jpg" alt="" className="we-city-photo we-city-photo-odesa" />
            <span className="we-city-label we-city-label-lviv">ЛЬВІВ</span>
            <span className="we-city-label we-city-label-odesa">ОДЕСА</span>

            <img src="/background_images/western-express-train.webp" alt="" className="we-train" />
            <span className="we-photo-credit">Фото Одеської опери: Konstantin Brizhnichenko, CC BY-SA 4.0</span>
        </div>
    );
}

export default WesternExpressSlide;
