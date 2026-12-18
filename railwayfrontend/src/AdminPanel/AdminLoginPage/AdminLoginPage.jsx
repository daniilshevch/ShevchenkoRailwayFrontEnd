import React, { useState, useEffect } from 'react';
import { Form, Input, Button, message } from 'antd';
import {
    LockOutlined,
    SafetyCertificateOutlined,
    GoogleOutlined,
    LogoutOutlined,
    ArrowRightOutlined,
    UserOutlined,
    MailOutlined,
    ArrowLeftOutlined,
    NodeIndexOutlined,
    ContainerOutlined,
    EnvironmentOutlined
} from '@ant-design/icons';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import "./AdminLoginPage.css";
import { SERVER_URL } from "../../../SystemUtils/ServerConnectionConfiguration/ConnectionConfiguration.js";

const AdminLoginPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [loading, setLoading] = useState(false);
    const [form] = Form.useForm();
    const [messageApi, contextHolder] = message.useMessage();

    // Стан для перевірки, чи вже є активна сесія
    const [isAlreadyLoggedIn, setIsAlreadyLoggedIn] = useState(false);
    const [adminName, setAdminName] = useState("");

    const fromPage = location.state?.from?.pathname || '/admin/dashboard';

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (token) {
            try {
                const decoded = jwtDecode(token);
                const role = decoded["role"] || decoded["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"];

                if (role === 'Administrator') {
                    setIsAlreadyLoggedIn(true);
                    // Спробуємо дістати ім'я з токена для персоналізації
                    const name = decoded["unique_name"] || decoded["sub"] || "Адміністратор";
                    setAdminName(name);
                } else {
                    messageApi.error("Даний google-акаунт не є адміністратором")
                    localStorage.removeItem('token');
                }
            } catch (e) {
                localStorage.removeItem('token');
            }
        }
    }, []);

    const handleAdminLogin = async () => {
        setLoading(true);
        try {
            const values = await form.validateFields();
            const response = await fetch(`${SERVER_URL}/Client-API/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(values),
            });

            if (!response.ok) throw new Error("Невірний логін або пароль");

            const data = await response.json();
            const token = data.token;
            const decoded = jwtDecode(token);
            const role = decoded["role"] || decoded["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"];

            if (role !== 'Administrator') {
                throw new Error("Доступ заборонено: Ви не є адміністратором");
            }

            localStorage.setItem('token', token);
            if (data.user_Id) localStorage.setItem('userId', data.user_Id);

            messageApi.success("Авторизація успішна");
            navigate(fromPage, { replace: true });
        } catch (error) {
            messageApi.error(error.message);
        } finally {
            setLoading(false);
        }
    };

    // Логіка входу через Google
    const handleGoogleLogin = () => {
        const returnOrigin = window.location.origin;
        const returnPath = window.location.pathname;
        const fullReturnUrl = `${returnOrigin}${returnPath}`;
        // Додаємо prompt=select_account, щоб Google завжди питав, який акаунт вибрати
        window.location.href = `${SERVER_URL}/Client-API/login-with-google?returnUrl=${fullReturnUrl}`;
    };

    // Функція розлогіну для входу під іншим акаунтом
    const handleLogoutAndStay = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('userId');
        setIsAlreadyLoggedIn(false);
        setAdminName("");
        messageApi.info("Ви вийшли з акаунта. Тепер ви можете увійти під іншими даними.");
    };

    // Ім'я (часто це пошта) переноситься перед «@», а не посеред слова
    const renderWrappableName = (name) => {
        const at_index = name.indexOf("@");
        if (at_index <= 0) return name;
        return <>{name.slice(0, at_index)}<wbr />{name.slice(at_index)}</>;
    };

    return (
        <>
            {contextHolder}
            <div className="alp-page">
                {/* Ліва частина: фото та фірмовий блок */}
                <aside className="alp-hero">
                    <Link to="/" className="alp-brand" aria-label="Shevchenko Railway — на основний сайт">
                        <img src="/background_images/44.png" alt="" className="alp-brand-logo" />
                        <span className="alp-brand-name">Shevchenko <span>Railway</span></span>
                    </Link>

                    <div className="alp-hero-body">
                        <span className="alp-hero-pill"><SafetyCertificateOutlined /> Адміністрування</span>
                        <h1 className="alp-hero-title">Панель керування залізницею</h1>
                        <p className="alp-hero-text">Маршрути, рейси, станції та вагонний парк — в одному місці.</p>

                        <ul className="alp-features">
                            <li><span className="alp-feature-icon"><NodeIndexOutlined /></span>Маршрути, рейси та зупинки</li>
                            <li><span className="alp-feature-icon"><ContainerOutlined /></span>Склад поїздів і вагонний парк</li>
                            <li><span className="alp-feature-icon"><EnvironmentOutlined /></span>Довідник станцій</li>
                        </ul>
                    </div>

                    <span className="alp-hero-footer">© {new Date().getFullYear()} Shevchenko Railway</span>
                </aside>

                {/* Права частина: форма */}
                <main className="alp-content">
                    <div className="alp-box">
                        {isAlreadyLoggedIn ? (
                            <div className="alp-session">
                                <span className="alp-session-icon"><UserOutlined /></span>
                                <span className="alp-session-caption">Активна сесія</span>
                                <h2 className="alp-title">Вітаємо!</h2>
                                <span className="alp-session-name">{renderWrappableName(adminName)}</span>
                                <p className="alp-subtitle">Ви вже авторизовані в системі як адміністратор.</p>

                                <div className="alp-session-actions">
                                    <Button
                                        type="primary"
                                        icon={<ArrowRightOutlined />}
                                        size="large"
                                        block
                                        className="alp-primary-btn"
                                        onClick={() => navigate(fromPage)}
                                    >
                                        Перейти до панелі керування
                                    </Button>

                                    <Button
                                        icon={<LogoutOutlined />}
                                        size="large"
                                        block
                                        className="alp-secondary-btn"
                                        onClick={handleLogoutAndStay}
                                    >
                                        Увійти під іншим акаунтом
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <>
                                <span className="alp-eyebrow">Службовий доступ</span>
                                <h2 className="alp-title">Вхід адміністратора</h2>
                                <p className="alp-subtitle">Будь ласка, авторизуйтесь для доступу до функцій керування</p>

                                <Form
                                    form={form}
                                    layout="vertical"
                                    size="large"
                                    requiredMark={false}
                                    className="alp-form"
                                    onFinish={handleAdminLogin}
                                >
                                    <Form.Item
                                        name="email"
                                        label="Email"
                                        rules={[{ required: true, type: 'email', message: 'Введіть коректний Email' }]}
                                    >
                                        <Input prefix={<MailOutlined />} placeholder="Системний Email" autoComplete="username" />
                                    </Form.Item>

                                    <Form.Item
                                        name="password"
                                        label="Пароль"
                                        rules={[{ required: true, message: 'Введіть пароль' }]}
                                    >
                                        <Input.Password prefix={<LockOutlined />} placeholder="Пароль" autoComplete="current-password" />
                                    </Form.Item>

                                    <Button
                                        type="primary"
                                        htmlType="submit"
                                        block
                                        loading={loading}
                                        className="alp-primary-btn"
                                    >
                                        Увійти через пароль
                                    </Button>

                                    <div className="alp-divider"><span>або</span></div>

                                    <Button
                                        icon={<GoogleOutlined />}
                                        onClick={handleGoogleLogin}
                                        block
                                        className="alp-google-btn"
                                    >
                                        Увійти через Google
                                    </Button>
                                </Form>
                            </>
                        )}

                        <Link to="/" className="alp-back-link"><ArrowLeftOutlined /> На основний сайт</Link>
                    </div>
                </main>
            </div>
        </>
    );
};

export default AdminLoginPage;