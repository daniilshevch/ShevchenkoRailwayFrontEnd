import React, { useState, useEffect } from 'react';
import { Layout, Menu, Avatar, Dropdown } from 'antd';
import {
    DashboardOutlined,
    GlobalOutlined,
    UserOutlined,
    SettingOutlined,
    BellOutlined,
    ContainerOutlined,
    DownOutlined,
    IdcardOutlined,
    LoginOutlined,
    EnvironmentOutlined,
    NodeIndexOutlined,
    LogoutOutlined
} from '@ant-design/icons';
import { Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import {
    userAuthenticationService
} from "../../../SystemUtils/UserAuthenticationService/UserAuthenticationService.js";
import { SERVER_URL } from "../../../SystemUtils/ServerConnectionConfiguration/ConnectionConfiguration.js";
import './AdminLayout.css';

const { Header, Content, Sider } = Layout;

const MainAdminLayout = () => {
    const [collapsed, setCollapsed] = useState(false);
    const [user, setUser] = useState(null);
    const [profileImageUrl, setProfileImageUrl] = useState(null);

    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        const currentUser = userAuthenticationService.getCurrentUser();
        setUser(currentUser);

        const fetchProfileImage = async () => {
            const token = localStorage.getItem("token");
            if (!token) {
                setProfileImageUrl("/unknown.jpg");
                return;
            }
            try {
                const response = await fetch(`${SERVER_URL}/Client-API/get-profile-image-for-current-user`, {
                    method: "GET",
                    headers: { "Authorization": `Bearer ${token}` }
                });
                if (!response.ok) throw new Error();

                const contentType = response.headers.get("content-type");
                if (contentType?.includes("application/json")) {
                    const data = await response.json();
                    setProfileImageUrl(data.imageUrl);
                } else {
                    const imageBlob = await response.blob();
                    setProfileImageUrl(URL.createObjectURL(imageBlob));
                }
            } catch {
                setProfileImageUrl("/unknown.jpg");
            }
        };
        fetchProfileImage();
    }, []);

    const handleLogout = () => {
        localStorage.removeItem("token");
        window.location.href = "/login"; // Повне перезавантаження для очищення стейту
    };

    // 2. Меню для Dropdown
    const profileMenuItems = [
        { key: "profile", icon: <UserOutlined />, label: <Link to="/profile">Мій профіль</Link> },
        { key: "tickets", icon: <IdcardOutlined />, label: <Link to="/">Основний сайт</Link> },
        { type: 'divider' },
        { key: "logout", icon: <LogoutOutlined />, label: "Вийти", onClick: handleLogout, danger: true },
    ];

    const sidebarItems = [
        { key: '/admin/dashboard', icon: <DashboardOutlined />, label: 'Головна' },
        { key: '/admin/train-routes-list', icon: <NodeIndexOutlined />, label: 'Маршрути' },
        { key: '/admin/stations-list', icon: <EnvironmentOutlined />, label: 'Станції' },
        { key: '/admin/carriages-list', icon: <ContainerOutlined />, label: 'Вагони' },
    ];

    // Назва поточного розділу для шапки (лише відображення)
    const sectionTitles = {
        '/admin/dashboard': 'Головна',
        '/admin/train-routes-list': 'Маршрути',
        '/admin/stations-list': 'Станції',
        '/admin/carriages-list': 'Вагони',
    };
    const getSectionTitle = (pathname) => {
        if (sectionTitles[pathname]) return sectionTitles[pathname];
        if (pathname.endsWith('/train-races-list')) return 'Рейси маршруту';
        if (pathname.endsWith('/info')) return 'Інформація про рейс';
        if (pathname.includes('/carriage-assistant/')) return 'Помічник провідника';
        return 'Панель керування';
    };

    // Ім'я (часто це пошта) показуємо повністю: якщо не влазить, переноситься перед «@»
    const renderWrappableName = (name) => {
        const at_index = name.indexOf("@");
        if (at_index <= 0) return name;
        return <>{name.slice(0, at_index)}<wbr />{name.slice(at_index)}</>;
    };

    // Шапка випадного меню профілю — у стилі меню користувача на сайті
    const renderProfileMenuPopup = (menu) => (
        <div className="adm-dropdown-panel">
            <div className="adm-dropdown-head">
                <Avatar src={profileImageUrl} icon={<UserOutlined />} size={42} />
                <div className="adm-dropdown-head-text">
                    <span className="adm-dropdown-name">{renderWrappableName(user?.name || "Адміністратор")}</span>
                    <span className="adm-dropdown-caption">Адміністратор</span>
                </div>
            </div>
            {menu}
        </div>
    );

    return (
        <Layout className="adm-root">
            <Sider
                collapsible
                breakpoint="md"
                collapsed={collapsed}
                onCollapse={(value) => setCollapsed(value)}
                width={236}
                className="adm-sider"
            >
                <Link to="/admin/dashboard" className="adm-brand" aria-label="Shevchenko Railway — панель керування">
                    <img src="/background_images/44.png" alt="" className="adm-brand-logo" />
                    {!collapsed && (
                        <span className="adm-brand-text">
                            <span className="adm-brand-name">Shevchenko <span>Railway</span></span>
                            <span className="adm-brand-caption">Панель керування</span>
                        </span>
                    )}
                </Link>
                {!collapsed && <div className="adm-menu-label">Розділи</div>}
                <Menu
                    theme="dark"
                    selectedKeys={[location.pathname]}
                    mode="inline"
                    items={sidebarItems}
                    onClick={({ key }) => navigate(key)}
                />
            </Sider>
            <Layout style={{ background: 'transparent' }}>
                <Header className="adm-header">
                    <div className="adm-header-title">
                        <span className="adm-header-crumb">Панель керування залізницею</span>
                        <span className="adm-header-section">{getSectionTitle(location.pathname)}</span>
                    </div>
                    <div className="adm-header-actions">
                        <Link to="/" className="adm-site-link" title="Основний сайт">
                            <GlobalOutlined /> <span>Основний сайт</span>
                        </Link>
                        {user ? (
                            <Dropdown
                                menu={{ items: profileMenuItems }}
                                popupRender={renderProfileMenuPopup}
                                rootClassName="adm-dropdown"
                                placement="bottomRight"
                                trigger={['click']}
                            >
                                <button type="button" className="adm-user" aria-label="Меню профілю адміністратора">
                                    <Avatar src={profileImageUrl} icon={<UserOutlined />} size={34} />
                                    <span className="adm-user-text">
                                        <span className="adm-user-name">{user.name || "Адміністратор"}</span>
                                        <span className="adm-user-role">Адміністратор</span>
                                    </span>
                                    <DownOutlined className="adm-user-caret" />
                                </button>
                            </Dropdown>
                        ) : (
                            <Avatar icon={<UserOutlined />} />
                        )}
                    </div>
                </Header>
                <Content className="adm-content">
                    <div className="adm-content-inner">
                        <Outlet />
                    </div>
                </Content>
            </Layout>
        </Layout>
    );
};

export default MainAdminLayout;