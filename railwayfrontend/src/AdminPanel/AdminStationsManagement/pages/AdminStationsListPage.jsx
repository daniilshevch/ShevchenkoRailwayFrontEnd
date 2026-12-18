import React, { useEffect, useState } from 'react';
import { Button, message, Card } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import AdminStationsTable from "../components/AdminStationsTable.jsx";
import AdminStationsCreateForm from "../components/AdminStationsCreateForm.jsx";
import { SERVER_URL } from "../../../../SystemUtils/ServerConnectionConfiguration/ConnectionConfiguration.js";

function AdminStationsListPage() {
    const [messageApi, contextHolder] = message.useMessage();
    const [stations, setStations] = useState([]);
    const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);

    const fetchStations = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${SERVER_URL}/Admin-API/get-stations`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!res.ok) throw new Error('Помилка завантаження станцій');

            const data = await res.json();
            setStations(data);
        } catch (err) {
            messageApi.error(err.message);
        }
    };

    useEffect(() => {
        fetchStations();
    }, []);

    return (
        <Card className="adm-page-card">
            {contextHolder}
            <div className="adm-page-head">
                <div>
                    <h1 className="adm-page-title">Реєстр залізничних станцій</h1>
                    <p className="adm-page-subtitle">
                        Довідник станцій: тип, область, залізнична філія та розташування
                        <span className="adm-count">{stations.length}</span>
                    </p>
                </div>
                <Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => setIsCreateModalVisible(true)}>
                    Створити станцію
                </Button>
            </div>

            <AdminStationsTable stations={stations} fetchStations={fetchStations} />

            <AdminStationsCreateForm
                fetchStations={fetchStations}
                isCreateModalVisible={isCreateModalVisible}
                setIsCreateModalVisible={setIsCreateModalVisible}
            />
        </Card>
    );
}

export default AdminStationsListPage;