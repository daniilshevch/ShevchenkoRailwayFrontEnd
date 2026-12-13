import React, { useEffect, useState } from 'react';
import { Button, message, Space } from 'antd';
import {
    PlusOutlined,
    CopyOutlined,
    ArrowLeftOutlined,
    EnvironmentOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import AdminTrainStopsTable from "./AdminTrainStopsTable.jsx";
import AdminTrainStopsCreateForm from "./AdminTrainStopsCreateForm.jsx";
import AdminTrainStopsCopyForm from "./AdminTrainStopsCopyForm.jsx";
import './AdminTrainStopsList.css';
import { SERVER_URL } from "../../../../SystemUtils/ServerConnectionConfiguration/ConnectionConfiguration.js";

function AdminTrainStopsList({ train_race_id }) {
    const [messageApi, contextHolder] = message.useMessage();
    const [trainStops, setTrainStops] = useState([]);
    const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);
    const [isCopyScheduleModalVisible, setIsCopyScheduleModalVisible] = useState(false);
    const navigate = useNavigate();

    const fetchTrainStops = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${SERVER_URL}/Admin-API/get-train-stops-for-train-race/${train_race_id}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Не вдалося завантажити розклад зупинок');
            const data = await res.json();
            setTrainStops(data);
        } catch (err) {
            messageApi.error(err.message);
        }
    };

    useEffect(() => {
        fetchTrainStops();
    }, [train_race_id]);

    return (
        <div className="adm-section">
            {contextHolder}
            <div className="adm-section-head">
                <div>
                    <h2 className="adm-section-title"><EnvironmentOutlined /> Розклад зупинок</h2>
                    <p className="adm-section-subtitle">
                        Станції рейсу <span className="adm-code">{train_race_id}</span>
                        <span className="adm-count">{trainStops.length}</span>
                    </p>
                </div>

                <Space wrap>
                    <Button
                        className="adm-secondary-btn"
                        icon={<CopyOutlined />}
                        onClick={() => setIsCopyScheduleModalVisible(true)}
                    >
                        Скопіювати з прототипу
                    </Button>
                    <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        onClick={() => setIsCreateModalVisible(true)}
                    >
                        Додати зупинку
                    </Button>
                </Space>
            </div>

            <AdminTrainStopsTable trainStops={trainStops} fetchTrainStops={fetchTrainStops} />

            <AdminTrainStopsCreateForm
                trainStops={trainStops}
                train_race_id={train_race_id}
                fetchTrainStops={fetchTrainStops}
                isCreateModalVisible={isCreateModalVisible}
                setIsCreateModalVisible={setIsCreateModalVisible}
            />
            <AdminTrainStopsCopyForm
                train_race_id={train_race_id}
                fetchTrainStops={fetchTrainStops}
                isCopyScheduleModalVisible={isCopyScheduleModalVisible}
                setIsCopyScheduleModalVisible={setIsCopyScheduleModalVisible}
            />
        </div>
    );
}

export default AdminTrainStopsList;