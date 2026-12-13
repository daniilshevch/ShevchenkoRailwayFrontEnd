import React, { useEffect, useState } from 'react';
import { Button, message, Space } from 'antd';
import { ArrowLeftOutlined, PlusOutlined, CopyOutlined, ReconciliationOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import AdminCarriageAssignmentsTable from "./AdminCarriageAssignmentsTable.jsx";
import AdminCarriageAssignmentsCreateForm from "./AdminCarriageAssignmentsCreateForm.jsx";
import AdminCarriageAssignmentsCopyForm from "./AdminCarriageAssignmentsCopyForm.jsx";
import './AdminCarriageAssignmentsList.css';
import { SERVER_URL } from "../../../../SystemUtils/ServerConnectionConfiguration/ConnectionConfiguration.js";

function AdminCarriageAssignmentsList({ train_race_id }) {
    const [messageApi, contextHolder] = message.useMessage();
    const [carriageAssignments, setCarriageAssignments] = useState([]);
    const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);
    const [isCopySquadModalVisible, setIsCopySquadModalVisible] = useState(false);
    const navigate = useNavigate();

    const fetchCarriageAssignments = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${SERVER_URL}/Admin-API/get-carriage-assignments-for-train-race/${train_race_id}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Не вдалося завантажити склад поїзда');
            const data = await res.json();
            setCarriageAssignments(data);
        } catch (err) {
            messageApi.error(err.message);
        }
    };

    useEffect(() => {
        fetchCarriageAssignments();
    }, [train_race_id]);

    return (
        <div className="adm-section">
            {contextHolder}
            <div className="adm-section-head">
                <div>
                    <h2 className="adm-section-title"><ReconciliationOutlined /> Склад поїзда</h2>
                    <p className="adm-section-subtitle">
                        Вагони рейсу <span className="adm-code">{train_race_id}</span>
                        <span className="adm-count">{carriageAssignments.length}</span>
                    </p>
                </div>

                <Space wrap>
                    <Button
                        className="adm-secondary-btn"
                        icon={<CopyOutlined />}
                        onClick={() => setIsCopySquadModalVisible(true)}
                    >
                        Скопіювати склад
                    </Button>
                    <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        onClick={() => setIsCreateModalVisible(true)}
                    >
                        Додати вагон
                    </Button>
                </Space>
            </div>

            <AdminCarriageAssignmentsTable
                train_race_id={train_race_id}
                carriageAssignments={carriageAssignments}
                fetchCarriageAssignments={fetchCarriageAssignments}
            />

            <AdminCarriageAssignmentsCreateForm
                train_race_id={train_race_id}
                fetchCarriageAssignments={fetchCarriageAssignments}
                isCreateModalVisible={isCreateModalVisible}
                setIsCreateModalVisible={setIsCreateModalVisible}
            />

            <AdminCarriageAssignmentsCopyForm
                train_race_id={train_race_id}
                fetchCarriageAssignments={fetchCarriageAssignments}
                isCopySquadModalVisible={isCopySquadModalVisible}
                setIsCopySquadModalVisible={setIsCopySquadModalVisible}
            />
        </div>
    );
}

export default AdminCarriageAssignmentsList;