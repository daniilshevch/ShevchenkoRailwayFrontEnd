import React from 'react';
import { Typography, Divider } from 'antd';
import './CarriageListLegend.css';

const { Text, Title } = Typography;

//January
function CarriageListLegend() {
    return (
        <div className="carriage-legend">
            <Title level={5} className="legend-main-title">Умовні позначки</Title>
            <div className="legend-layout">
                <div className="legend-left-side">
                    <div className="legend-class-row">
                        <div className="legend-visuals">
                            <span className="legend-class-badge legend-class-a">A</span>
                            <div className="seat-sample seat seat-free seat-A">1</div>
                        </div>
                        <div className="legend-text">
                            <Text strong className="class-title">Клас A — Елітні вагони з передовими технологіями</Text>
                            <Text type="secondary" className="class-desc">Телевізор в купе, душ, сейфи для особистих речей, електронна карта-ключ для купе</Text>
                        </div>
                    </div>
                    <div className="legend-class-row">
                        <div className="legend-visuals">
                            <span className="legend-class-badge legend-class-b">B</span>
                            <div className="seat-sample seat seat-free seat-B">1</div>
                        </div>
                        <div className="legend-text">
                            <Text strong className="class-title">Клас B — Покращений варіант з ексклюзивними послугами</Text>
                            <Text type="secondary" className="class-desc">Безкоштовний WI-FI, доставка їжі з вагону-ресторану</Text>
                        </div>
                    </div>
                    <div className="legend-class-row">
                        <div className="legend-visuals">
                            <span className="legend-class-badge legend-class-c">C</span>
                            <div className="seat-sample seat seat-free seat-C">1</div>
                        </div>
                        <div className="legend-text">
                            <Text strong className="class-title">Клас C — Базовий варіант для комфортних поїздок</Text>
                            <Text type="secondary" className="class-desc">Кондиціонування повітря, розетки, продаж снеків та напоїв</Text>
                        </div>
                    </div>
                </div>
                <Divider type="vertical" className="legend-divider-vertical" />
                <div className="legend-right-side">
                    <div className="status-grid">
                        <div className="legend-item">
                            <div className="seat-sample seat seat-taken">1</div>
                            <Text className="status-label">Зайняте місце</Text>
                        </div>
                        <div className="legend-item">
                            <div className="seat-sample seat seat-selected-in-potential-cart">1</div>
                            <Text className="status-label">У кошику</Text>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default CarriageListLegend;