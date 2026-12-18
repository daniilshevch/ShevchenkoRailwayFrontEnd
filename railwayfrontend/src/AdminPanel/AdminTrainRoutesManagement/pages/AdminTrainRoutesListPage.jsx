import React, { useEffect, useState } from 'react';
import { Button, message, Card } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import AdminTrainRoutesTable from "../components/AdminTrainRoutesTable.jsx";
import AdminTrainRoutesCreateForm from "../components/AdminTrainRoutesCreateForm.jsx";
import './AdminTrainRoutesListPage.css';
import { SERVER_URL } from "../../../../SystemUtils/ServerConnectionConfiguration/ConnectionConfiguration.js";

function AdminTrainRoutesListPage() {
    const [messageApi, contextHolder] = message.useMessage();
    const [routes, setRoutes] = useState([]);
    const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);

    const fetchRoutes = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${SERVER_URL}/Admin-API/get-train-routes`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!res.ok) throw new Error(`Помилка ${res.status}: Доступ обмежено`);

            const data = await res.json();
            setRoutes(data);
        }
        catch(err) {
            messageApi.error(err.message);
        }
    };

    useEffect(() => {
        fetchRoutes();
    }, []);

    return (
        <Card className="adm-page-card">
            {contextHolder}
            <div className="adm-page-head">
                <div>
                    <h1 className="adm-page-title">Управління маршрутами</h1>
                    <p className="adm-page-subtitle">
                        Маршрути поїздів, їхні характеристики та перехід до рейсів
                        <span className="adm-count">{routes.length}</span>
                    </p>
                </div>
                <Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => setIsCreateModalVisible(true)}>
                    Створити маршрут
                </Button>
            </div>
            <AdminTrainRoutesTable routes={routes} fetchRoutes={fetchRoutes} />
            <AdminTrainRoutesCreateForm
                fetchRoutes={fetchRoutes}
                isCreateModalVisible={isCreateModalVisible}
                setIsCreateModalVisible={setIsCreateModalVisible}
            />
        </Card>
    );
}

export default AdminTrainRoutesListPage;