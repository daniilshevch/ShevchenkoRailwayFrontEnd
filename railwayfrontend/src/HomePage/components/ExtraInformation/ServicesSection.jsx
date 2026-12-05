import React from 'react';
import {
    CarOutlined,
    TeamOutlined,
    SearchOutlined,
    CustomerServiceOutlined,
    FileProtectOutlined,
    UsergroupAddOutlined,
    CoffeeOutlined,
    EnvironmentOutlined,
    RocketOutlined,
    SafetyCertificateOutlined
} from '@ant-design/icons';
import './ServicesSection.css';

const services = [
    { title: "Квитки для військових", desc: "Пріоритетне бронювання та спеціальні умови для захисників.", icon: <TeamOutlined /> },
    { title: "Вагон-автомобілевоз", desc: "Подорожуйте разом із власним авто у спеціальному вагоні.", icon: <CarOutlined /> },
    { title: "Пошук забутих речей", desc: "Допоможемо знайти та повернути речі, залишені у поїзді.", icon: <SearchOutlined /> },
    { title: "Shevchenko Lounge", desc: "Зона комфорту та очікування на ключових вокзалах.", icon: <CoffeeOutlined /> },
    { title: "Претензійне повернення", desc: "Повернення квитків через скасовані рейси та нещасні випадки.", icon: <FileProtectOutlined /> },
    { title: "Групове замовлення", desc: "Оформлення квитків для груп від 10 людей заздалегідь.", icon: <UsergroupAddOutlined /> },
    { title: "Вокзальний помічник", desc: "Супровід та допомога з багажем для маломобільних пасажирів.", icon: <CustomerServiceOutlined /> },
    { title: "Інклюзивний вагон", desc: "Комфортна подорож для людей з інвалідністю та їх супровідників.", icon: <SafetyCertificateOutlined /> },
    { title: "Мапа безбар'єрності", desc: "Інформація про доступність вокзалів України для кожного.", icon: <EnvironmentOutlined /> },
    { title: "Дитяча Залізниця", desc: "Захоплива подорож містом для всієї родини.", icon: <RocketOutlined /> }
];

const ServicesSection = () => {
    return (
        <section id="services" className="services-section" aria-labelledby="services-title">
            <div className="services-container">
                <div className="services-header">
                    <h2 id="services-title" className="services-title">Сервіси для пасажирів</h2>
                    <p className="services-subtitle">
                        Додаткові послуги для вашої комфортної подорожі залізницею
                    </p>
                </div>

                <ul className="services-grid">
                    {services.map((service) => (
                        <li key={service.title} className="service-card">
                            <div className="service-icon" aria-hidden="true">{service.icon}</div>
                            <div>
                                <h3 className="service-title">{service.title}</h3>
                                <p className="service-desc">{service.desc}</p>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
};

export default ServicesSection;
