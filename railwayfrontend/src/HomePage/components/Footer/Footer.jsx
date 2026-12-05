import React from 'react';
import {
    GithubOutlined,
    LinkedinOutlined,
    SendOutlined,
    MailOutlined,
    PhoneOutlined
} from '@ant-design/icons';
import { Link } from 'react-router-dom';
import './Footer.css';
import { WESTERN_EXPRESS_PHOTO_CREDITS } from '../BackgroundImageCarousel/westernExpressPhotoCredits.js';

const Footer = () => {
    return (
        <footer className="footer-wrapper">
            <div className="footer-container">
                <div className="footer-grid">
                    <div className="footer-brand-block">
                        <div className="footer-brand">
                            <img src="/background_images/44.png" alt="" className="footer-logo" />
                            <span className="footer-brand-name">Shevchenko Railway</span>
                        </div>
                        <p className="footer-slogan">
                            Перша приватна залізнична компанія України.
                            Комфорт, безпека та сучасні технології у кожній подорожі.
                        </p>
                    </div>

                    <nav aria-labelledby="footer-passengers">
                        <h2 id="footer-passengers" className="footer-title">Пасажирам</h2>
                        <ul className="footer-links">
                            <li><Link to="/#ticket-search">Пошук квитків</Link></li>
                            <li><Link to="/#schedule-board">Розклад руху</Link></li>
                            <li><Link to="/#services">Сервіси</Link></li>
                            <li><Link to="/user-ticket-bookings/active">Мої квитки</Link></li>
                        </ul>
                    </nav>

                    <div>
                        <h2 className="footer-title">Допомога</h2>
                        <ul className="footer-links footer-contacts">
                            <li><a href="tel:+380663439944"><PhoneOutlined /> +38 066 343 99 44</a></li>
                            <li><a href="mailto:shevchenkorailway@gmail.com"><MailOutlined /> shevchenkorailway@gmail.com</a></li>
                            <li><span><SendOutlined /> Telegram-бот</span></li>
                        </ul>
                    </div>

                    <div>
                        <h2 className="footer-title">Стежте за нами</h2>
                        <div className="footer-socials">
                            <a href="https://github.com" target="_blank" rel="noreferrer" aria-label="GitHub"><GithubOutlined /></a>
                            <a href="https://linkedin.com" target="_blank" rel="noreferrer" aria-label="LinkedIn"><LinkedinOutlined /></a>
                        </div>
                    </div>
                </div>

                <div className="footer-bottom">
                    <span>© {new Date().getFullYear()} Shevchenko Railway. Всі права захищені.</span>
                    <span className="footer-photo-credits">
                        Фото на головній (Wikimedia Commons):{' '}
                        {WESTERN_EXPRESS_PHOTO_CREDITS.map((credit, index) => (
                            <React.Fragment key={credit.sourceUrl}>
                                {index > 0 && '; '}
                                <a href={credit.sourceUrl} target="_blank" rel="noopener noreferrer">{credit.subject}</a>
                                {' — '}{credit.author},{' '}
                                {credit.licenseUrl
                                    ? <a href={credit.licenseUrl} target="_blank" rel="noopener noreferrer">{credit.license}</a>
                                    : credit.license}
                            </React.Fragment>
                        ))}
                    </span>
                    <div className="footer-bottom-links">
                        <span>Політика конфіденційності</span>
                        <span>Публічна оферта</span>
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
