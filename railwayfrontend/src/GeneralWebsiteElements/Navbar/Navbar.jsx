import { Link, useLocation, useNavigate } from 'react-router-dom';
import "./Navbar.css";
import {
    userAuthenticationService,
    AUTH_CHANGED_EVENT
} from "../../../SystemUtils/UserAuthenticationService/UserAuthenticationService.js";
import { Dropdown, Badge, Avatar, Drawer, Button } from 'antd';
import {
    DownOutlined,
    UserOutlined,
    IdcardOutlined,
    LogoutOutlined,
    LoginOutlined,
    ShoppingCartOutlined,
    MenuOutlined,
    RobotOutlined,
} from '@ant-design/icons';
import { useEffect, useState } from "react";
import { useAiChat } from "../../AiAssistant/context/AiChatContext.js";
import { AI_ASSISTANT_ENABLED } from "../../AiAssistant/aiAssistantConfig.js";

const navigationLinks = [
    { label: "Головна", to: "/", sectionId: null },
    { label: "Пошук квитків", to: "/#ticket-search", sectionId: "ticket-search" },
    { label: "Розклад руху", to: "/#schedule-board", sectionId: "schedule-board" },
    { label: "Сервіси", to: "/#services", sectionId: "services" },
];

// Для залогіненого користувача замість «Сервіси» показуємо «Мої квитки»
const myTicketsLink = { label: "Мої квитки", to: "/user-ticket-bookings/active", isPage: true };

const CART_PAGE = "/user-ticket-bookings/in-progress";

const readCartCount = () => {
    try {
        const cartData = JSON.parse(localStorage.getItem("potentialTicketsCart"));
        return cartData?.potentialTicketsList?.length ?? 0;
    } catch {
        return 0;
    }
};

// Українська форма слова «квиток» для числа
const ticketsWord = (count) => {
    const lastTwo = count % 100;
    const last = count % 10;
    if (lastTwo >= 11 && lastTwo <= 14) return "квитків";
    if (last === 1) return "квиток";
    if (last >= 2 && last <= 4) return "квитки";
    return "квитків";
};

function Navbar() {
    const [user, setUser] = useState(() => userAuthenticationService.getCurrentUser());
    const [profileImageUrl, setProfileImageUrl] = useState(null);
    const [cartCount, setCartCount] = useState(readCartCount);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isScrolled, setIsScrolled] = useState(false);
    const navigate = useNavigate();
    const { openChat } = useAiChat();
    const location = useLocation();

    // Користувач і аватар перечитуються при монтуванні, після входу через Google
    // (токен з'являється вже після першого відмальовування) і при зміні сховища в іншій вкладці
    useEffect(() => {
        const blobUrls = [];
        let isActive = true;
        let loadRequestId = 0;

        const refreshUser = async () => {
            setUser(userAuthenticationService.getCurrentUser());
            const requestId = ++loadRequestId;
            const imageLoadResult = await userAuthenticationService.fetchProfileImage();
            if (imageLoadResult.type === "blob") {
                blobUrls.push(imageLoadResult.value);
            }
            if (isActive && requestId === loadRequestId) {
                setProfileImageUrl(imageLoadResult.value);
            }
        };
        const updateCartCount = () => setCartCount(readCartCount());
        const handleStorageChange = () => {
            updateCartCount();
            refreshUser();
        };

        refreshUser();
        window.addEventListener(AUTH_CHANGED_EVENT, refreshUser);
        window.addEventListener('storage', handleStorageChange);
        window.addEventListener('cartUpdated', updateCartCount);

        return () => {
            isActive = false;
            window.removeEventListener(AUTH_CHANGED_EVENT, refreshUser);
            window.removeEventListener('storage', handleStorageChange);
            window.removeEventListener('cartUpdated', updateCartCount);
            blobUrls.forEach((blobUrl) => URL.revokeObjectURL(blobUrl));
        };
    }, []);

    useEffect(() => {
        const handleScroll = () => setIsScrolled(window.scrollY > 8);
        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Мобільне меню закривається після переходу на іншу сторінку чи секцію
    useEffect(() => {
        setIsMenuOpen(false);
    }, [location.pathname, location.hash]);

    const visibleNavigationLinks = user
        ? navigationLinks.map((link) => (link.sectionId === "services" ? myTicketsLink : link))
        : navigationLinks;

    const isLinkActive = (link) => {
        if (link.isPage) {
            return location.pathname.startsWith("/user-ticket-bookings") && location.pathname !== CART_PAGE;
        }
        if (location.pathname !== "/") return false;
        if (link.sectionId === null) return location.hash === "";
        return location.hash === `#${link.sectionId}`;
    };

    // Повторний клік на ту саму секцію не змінює hash, тому прокручуємо вручну
    const handleSectionLinkClick = (event, link) => {
        setIsMenuOpen(false);
        if (link.isPage || location.pathname !== "/") return;
        const isSameTarget = link.sectionId === null ? location.hash === "" : location.hash === `#${link.sectionId}`;
        if (!isSameTarget) return;
        event.preventDefault();
        if (link.sectionId === null) {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
            document.getElementById(link.sectionId)?.scrollIntoView({ behavior: 'smooth' });
        }
    };

    const handleLogout = () => {
        userAuthenticationService.logout();
    };

    // Пункт меню з підписом під назвою (лише оформлення)
    const renderUserMenuLabel = (title, subtitle) => (
        <span className="nud-item-text">
            <span className="nud-item-title">{title}</span>
            <span className="nud-item-subtitle">{subtitle}</span>
        </span>
    );

    const userMenuItems = [
        { key: "profile", icon: <UserOutlined />, label: <Link to="/profile">{renderUserMenuLabel("Профіль", "Особисті дані та налаштування")}</Link> },
        { key: "tickets", icon: <IdcardOutlined />, label: <Link to="/user-ticket-bookings/active">{renderUserMenuLabel("Мої квитки", "Активні та минулі поїздки")}</Link> },
        { type: 'divider' },
        { key: "logout", icon: <LogoutOutlined />, label: "Вийти", onClick: handleLogout, danger: true },
    ];

    // Ім'я (часто це пошта) показуємо повністю: якщо не влазить, переноситься перед «@»
    const renderWrappableUserName = (name) => {
        if (!name) return name;
        const at_index = name.indexOf("@");
        if (at_index <= 0) return name;
        return <>{name.slice(0, at_index)}<wbr />{name.slice(at_index)}</>;
    };

    // Випадне меню користувача: шапка з аватаром і саме меню
    const renderUserMenuPopup = (menu) => (
        <div className="nud-panel">
            <div className="nud-head">
                <Avatar src={profileImageUrl} icon={<UserOutlined />} size={42} className="nud-head-avatar" />
                <div className="nud-head-text">
                    <span className="nud-head-name">{renderWrappableUserName(user?.name)}</span>
                    <span className="nud-head-caption">Особистий кабінет</span>
                </div>
            </div>
            {menu}
        </div>
    );

    const renderNavigationLinks = (className) => visibleNavigationLinks.map((link) => (
        <li key={link.to}>
            <Link
                to={link.to}
                className={`${className}${isLinkActive(link) ? " is-active" : ""}`}
                aria-current={isLinkActive(link) ? "page" : undefined}
                onClick={(event) => handleSectionLinkClick(event, link)}
            >
                {link.label}
            </Link>
        </li>
    ));

    return (
        <header className={`navbar-wrapper${isScrolled ? " is-scrolled" : ""}`}>
            <div className="navbar-inner">
                <Link to="/" className="navbar-brand" aria-label="Shevchenko Railway — на головну">
                    <img src="/background_images/44.png" alt="" className="navbar-logo" />
                    <span className="navbar-brand-name">Shevchenko <span>Railway</span></span>
                </Link>

                <nav className="navbar-links" aria-label="Основна навігація">
                    <ul>{renderNavigationLinks("navbar-link")}</ul>
                </nav>

                <div className="navbar-actions">
                    {AI_ASSISTANT_ENABLED && (
                        <button
                            type="button"
                            className="navbar-assistant"
                            onClick={() => openChat()}
                            aria-label="Відкрити чат з AI-помічником"
                        >
                            <RobotOutlined /> <span>Помічник</span>
                        </button>
                    )}

                    {cartCount > 0 && (
                        <button
                            type="button"
                            className="navbar-icon-button"
                            onClick={() => navigate(CART_PAGE)}
                            aria-label={`Кошик: ${cartCount} ${ticketsWord(cartCount)}`}
                            title="Квитки в процесі оформлення"
                        >
                            <Badge count={cartCount} size="small" offset={[2, -2]} color="#0052cc">
                                <ShoppingCartOutlined className="navbar-icon" />
                            </Badge>
                        </button>
                    )}

                    {user ? (
                        <Dropdown
                            menu={{ items: userMenuItems }}
                            popupRender={renderUserMenuPopup}
                            rootClassName="nud-dropdown"
                            placement="bottomRight"
                            trigger={['click']}
                        >
                            <button type="button" className="navbar-user" aria-label={`Меню користувача ${user.name}`}>
                                <Avatar src={profileImageUrl} icon={<UserOutlined />} size={34} className="navbar-user-avatar" />
                                <span className="navbar-user-name">{user.name}</span>
                                <DownOutlined className="navbar-user-caret" />
                            </button>
                        </Dropdown>
                    ) : (
                        <Link to="/login" className="navbar-login">
                            <LoginOutlined /> <span>Увійти</span>
                        </Link>
                    )}

                    <button
                        type="button"
                        className="navbar-icon-button navbar-burger"
                        onClick={() => setIsMenuOpen(true)}
                        aria-label="Відкрити меню"
                        aria-expanded={isMenuOpen}
                        aria-controls="navbar-mobile-menu"
                    >
                        <MenuOutlined className="navbar-icon" />
                    </button>
                </div>
            </div>

            <Drawer
                id="navbar-mobile-menu"
                open={isMenuOpen}
                onClose={() => setIsMenuOpen(false)}
                placement="right"
                width={300}
                title="Меню"
                className="navbar-drawer"
            >
                <nav aria-label="Мобільна навігація">
                    <ul className="navbar-drawer-links">
                        {renderNavigationLinks("navbar-drawer-link")}
                    </ul>
                </nav>

                {AI_ASSISTANT_ENABLED && (
                    <button
                        type="button"
                        className="navbar-drawer-assistant"
                        onClick={() => {
                            setIsMenuOpen(false);
                            openChat();
                        }}
                    >
                        <RobotOutlined />
                        <span>
                            <strong>AI-помічник</strong>
                            <small>Знайде поїзд і відповість на запитання</small>
                        </span>
                    </button>
                )}

                <div className="navbar-drawer-account">
                    {user ? (
                        <>
                            <div className="navbar-drawer-user">
                                <Avatar src={profileImageUrl} icon={<UserOutlined />} size={40} />
                                <span>{user.name}</span>
                            </div>
                            <Link to="/profile" className="navbar-drawer-link"><UserOutlined /> Профіль</Link>
                            <Link to="/user-ticket-bookings/active" className="navbar-drawer-link"><IdcardOutlined /> Мої квитки</Link>
                            <Button danger block icon={<LogoutOutlined />} onClick={handleLogout} className="navbar-drawer-logout">
                                Вийти
                            </Button>
                        </>
                    ) : (
                        <Button type="primary" block size="large" icon={<LoginOutlined />} onClick={() => navigate("/login")}>
                            Увійти
                        </Button>
                    )}
                </div>
            </Drawer>
        </header>
    );
}

export default Navbar;
