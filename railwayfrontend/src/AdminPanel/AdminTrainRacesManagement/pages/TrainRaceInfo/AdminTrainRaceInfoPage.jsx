import React from 'react';
import { useParams, useNavigate } from "react-router-dom";
import { Card, Tabs, Button } from 'antd';
import {
    ArrowLeftOutlined,
    ContainerOutlined,
    InfoCircleOutlined,
    EnvironmentOutlined
} from '@ant-design/icons';
import AdminTrainStopsList from "../../../AdminTrainStopsManagement/components/AdminTrainStopsList.jsx";
import AdminCarriageAssignmentsList from "../../../AdminCarriageAssignmentsManagement/components/AdminCarriageAssignmentsList.jsx";

function AdminTrainRaceInfoPage() {
    const { train_race_id } = useParams();
    const navigate = useNavigate();


    const tabItems = [
        {
            key: '1',
            label: (
                <span>
                    <EnvironmentOutlined /> Розклад зупинок
                </span>
            ),
            children: <AdminTrainStopsList train_race_id={train_race_id} />,
        },
        {
            key: '2',
            label: (
                <span>
                    <ContainerOutlined /> Склад поїзда
                </span>
            ),
            children: <AdminCarriageAssignmentsList train_race_id={train_race_id} />,
        },
    ];

    return (
        <div className="adm-race-page">
            {/* Заголовок і зведення рейсу */}
            <Card className="adm-page-card" style={{ marginBottom: 16 }}>
                <div className="adm-page-head">
                    <div className="adm-page-head-main">
                        <Button
                            className="adm-back-btn"
                            icon={<ArrowLeftOutlined />}
                            onClick={() => navigate(-1)}
                            aria-label="Назад"
                        />
                        <div>
                            <h1 className="adm-page-title">Характеристика рейсу</h1>
                            <p className="adm-page-subtitle">Керування розкладом та складом рейсу поїзда</p>
                        </div>
                    </div>
                    <span className="adm-code adm-code--lg">{train_race_id}</span>
                </div>

                <div className="adm-race-summary">
                    <div className="adm-race-fact">
                        <span className="adm-race-fact-label"><InfoCircleOutlined /> Рейс</span>
                        <span className="adm-race-fact-value">{train_race_id}</span>
                    </div>
                    <div className="adm-race-fact">
                        <span className="adm-race-fact-label">Статус</span>
                        <span className="adm-race-fact-value"><span className="adm-chip adm-chip--blue">Активний</span></span>
                    </div>
                    <div className="adm-race-fact">
                        <span className="adm-race-fact-label">Тип управління</span>
                        <span className="adm-race-fact-value">Адміністративний</span>
                    </div>
                </div>
            </Card>

            {/* Розклад і склад */}
            <Card className="adm-page-card">
                <Tabs
                    className="adm-race-tabs"
                    defaultActiveKey="1"
                    items={tabItems}
                    size="large"
                    animated={{ inkBar: true, tabPane: true }}
                />
            </Card>
        </div>
    );
}

export default AdminTrainRaceInfoPage;