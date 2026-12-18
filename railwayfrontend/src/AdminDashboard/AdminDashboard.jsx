import { Link } from 'react-router-dom';
import {
    ArrowUpOutlined,
    GlobalOutlined,
    NodeIndexOutlined,
    EnvironmentOutlined,
    ContainerOutlined,
    RightOutlined,
    ClockCircleOutlined,
} from '@ant-design/icons';
import './AdminDashboard.css';

// Ті самі показники й оновлення, що й раніше (дані-заглушки) — змінено лише оформлення
const stats = [
    { key: 'routes', title: 'Активні маршрути', value: '42', icon: <GlobalOutlined />, tone: 'blue' },
    { key: 'sales', title: 'Продажі за день', value: '1128', suffix: 'грн', icon: <ArrowUpOutlined />, tone: 'green' },
];

const recentUpdates = ['Рейс 2К оновлено', 'Додано новий вагон 0163'];

const quickLinks = [
    { to: '/admin/train-routes-list', title: 'Маршрути', text: 'Поїзди, рейси, зупинки та склад', icon: <NodeIndexOutlined /> },
    { to: '/admin/stations-list', title: 'Станції', text: 'Довідник станцій і регіонів', icon: <EnvironmentOutlined /> },
    { to: '/admin/carriages-list', title: 'Вагони', text: 'Парк вагонів, типи та класи', icon: <ContainerOutlined /> },
];

export const AdminDashboard = () => (
    <div className="adb-page">
        <section className="adb-hero">
            <div>
                <span className="adb-hero-pill">Shevchenko Railway</span>
                <h1 className="adb-hero-title">Панель керування</h1>
                <p className="adb-hero-text">Маршрути, рейси, станції та вагонний парк — в одному місці.</p>
            </div>
        </section>

        <div className="adb-stats">
            {stats.map((stat) => (
                <div key={stat.key} className={`adb-stat adb-stat--${stat.tone}`}>
                    <span className="adb-stat-icon">{stat.icon}</span>
                    <div>
                        <div className="adb-stat-title">{stat.title}</div>
                        <div className="adb-stat-value">
                            {stat.value}
                            {stat.suffix && <span className="adb-stat-suffix">{stat.suffix}</span>}
                        </div>
                    </div>
                </div>
            ))}
        </div>

        <div className="adb-grid">
            <section className="adb-card">
                <h2 className="adb-card-title">Розділи</h2>
                <div className="adb-links">
                    {quickLinks.map((link) => (
                        <Link key={link.to} to={link.to} className="adb-link">
                            <span className="adb-link-icon">{link.icon}</span>
                            <span className="adb-link-text">
                                <span className="adb-link-title">{link.title}</span>
                                <span className="adb-link-subtitle">{link.text}</span>
                            </span>
                            <RightOutlined className="adb-link-arrow" />
                        </Link>
                    ))}
                </div>
            </section>

            <section className="adb-card">
                <h2 className="adb-card-title">Останні оновлення рейсів</h2>
                <ul className="adb-updates">
                    {recentUpdates.map((item) => (
                        <li key={item} className="adb-update">
                            <span className="adb-update-dot" />
                            <div className="adb-update-text">
                                <span className="adb-update-title">{item}</span>
                                <span className="adb-update-time"><ClockCircleOutlined /> 5 хвилин тому</span>
                            </div>
                            <span className="adb-update-tag">Info</span>
                        </li>
                    ))}
                </ul>
            </section>
        </div>
    </div>
);
