import React from 'react';
import { Carousel } from 'antd';
import './BackgroundImageCarousel.css';

const backgroundImages = [
    "/background_images/station1.jpg",
    "/background_images/station2.jpg",
    "/background_images/station3.jpg",
    "/background_images/lutsk1night.jpg",
    "/background_images/lviv1day.png",
];

// Декоративний фон hero-секції: зображення не несуть змісту, тому alt порожній
const BackgroundImageCarousel = () => {
    return (
        <div className="hero-background-carousel" aria-hidden="true">
            <Carousel autoplay={{ dotDuration: true }} autoplaySpeed={6000} effect="fade" speed={1200} dots={false}>
                {backgroundImages.map((imageSource) => (
                    <div key={imageSource} className="hero-background-slide">
                        <img src={imageSource} alt="" className="hero-background-image" />
                    </div>
                ))}
            </Carousel>
        </div>
    );
};

export default BackgroundImageCarousel;
