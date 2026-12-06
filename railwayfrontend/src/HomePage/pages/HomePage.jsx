import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from "react-router-dom";
import dayjs from 'dayjs';
import { SearchOutlined, AppstoreOutlined, IdcardOutlined, FilePdfOutlined, ArrowRightOutlined } from '@ant-design/icons';
import './HomePage.css';
import BackgroundImageCarousel from "../components/BackgroundImageCarousel/BackgroundImageCarousel.jsx";
import TripsSearchForm from "../components/TripsSearchForm/TripsSearchForm.jsx";
import StationBoard from "../../TrainScheduleThroughStation/StationBoard/StationBoard.jsx";
import ServicesSection from "../components/ExtraInformation/ServicesSection.jsx";
import Footer from "../components/Footer/Footer.jsx";
import AiAssistantPromo from "../../AiAssistant/components/AiAssistantPromo.jsx";
import { AI_ASSISTANT_ENABLED } from "../../AiAssistant/aiAssistantConfig.js";

const SCROLLABLE_SECTIONS = ['ticket-search', 'schedule-board', 'services'];

const journeySteps = [
    { icon: <SearchOutlined />, title: "Знайдіть поїзд", text: "Оберіть станції та дату — побачите всі рейси з вільними місцями й цінами." },
    { icon: <AppstoreOutlined />, title: "Оберіть місце", text: "Інтерактивна схема вагона: плацкарт, купе, СВ чи сидячий." },
    { icon: <IdcardOutlined />, title: "Оформіть квиток", text: "Місце резервується одразу, а дані пасажирів вводяться за хвилину." },
    { icon: <FilePdfOutlined />, title: "Отримайте PDF", text: "Квиток надходить на пошту й завжди доступний в особистому кабінеті." },
];

const NEWS_SLIDE_INDEX = 0;

function HomePage()
{
    const { hash } = useLocation();
    const navigate = useNavigate();
    const [activeSlide, setActiveSlide] = useState(NEWS_SLIDE_INDEX);
    const isNewsSlide = activeSlide === NEWS_SLIDE_INDEX;

    const openWesternExpressSearch = () => {
        const tomorrow = dayjs().add(1, 'day').format('YYYY-MM-DD');
        navigate(`/search-trips/Lviv/Odesa-Holovna?departure-date=${tomorrow}`);
    };

    useEffect(() => {
        const sectionId = hash.replace('#', '');
        if (SCROLLABLE_SECTIONS.includes(sectionId)) {
            document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [hash]);

    return (
        <div className="home-container">
            <section id="ticket-search" className={`hero-section${isNewsSlide ? ' hero-section-news' : ''}`}>
                <BackgroundImageCarousel onSlideChange={setActiveSlide} />
                <div className="hero-overlay" aria-hidden="true" />

                <div className="hero-content">
                    {isNewsSlide ? (
                        <div className="hero-text hero-text-news" key="news">
                            <span className="hero-eyebrow hero-eyebrow-news">Новина · Львів — Одеса</span>
                            <h1 className="hero-title">
                                Запускаємо <span className="hero-title-accent">«Західний Експрес»</span>
                            </h1>
                            <p className="hero-subtitle">
                                Найкращий поїзд між Львовом та Одесою: від середньовічних вулиць до Чорного моря
                                за одну ніч у комфортному вагоні.
                            </p>
                            <button type="button" className="hero-news-button" onClick={openWesternExpressSearch}>
                                Квитки Львів → Одеса <ArrowRightOutlined />
                            </button>
                        </div>
                    ) : (
                        <div className="hero-text" key="default">
                            <span className="hero-eyebrow">Shevchenko Railway</span>
                            <h1 className="hero-title">
                                Нове покоління <span className="hero-title-accent">української залізниці</span>
                            </h1>
                            <p className="hero-subtitle">
                                Квитки на поїзди онлайн: обирайте місце на схемі вагона, оплачуйте кілька квитків
                                однією транзакцією та отримуйте PDF на пошту.
                            </p>
                            <ul className="hero-highlights">
                                <li>Купівля квитків на декілька рейсів однією оплатою</li>
                                <li>AI-асистент для комфортної взаємодії з сайтом</li>
                                <li>Вхід через Google</li>
                            </ul>
                        </div>
                    )}

                    <div className="hero-form">
                        <TripsSearchForm />
                    </div>
                </div>
            </section>

            {AI_ASSISTANT_ENABLED && <AiAssistantPromo />}

            <section className="journey-section" aria-labelledby="journey-title">
                <div className="home-section-inner">
                    <h2 id="journey-title" className="home-section-title">Як купити квиток</h2>
                    <ol className="journey-steps">
                        {journeySteps.map((step, index) => (
                            <li key={step.title} className="journey-step">
                                <div className="journey-step-icon" aria-hidden="true">{step.icon}</div>
                                <span className="journey-step-number">Крок {index + 1}</span>
                                <h3 className="journey-step-title">{step.title}</h3>
                                <p className="journey-step-text">{step.text}</p>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>

            <section id="schedule-board" className="board-section" aria-labelledby="board-title">
                <div className="home-section-inner">
                    <div className="home-section-heading">
                        <h2 id="board-title" className="home-section-title">Розклад руху</h2>
                        <p className="home-section-subtitle">
                            Онлайн-табло прибуття та відправлення поїздів по будь-якій станції.
                        </p>
                    </div>
                    <StationBoard />
                </div>
            </section>

            <ServicesSection />
            <Footer />
        </div>
    )
}
export default HomePage;
