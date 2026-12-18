import React, { useEffect, useState } from 'react';
import { Button, message, Card } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import AdminCarriagesTable from "../components/AdminCarriagesTable.jsx";
import AdminCarriagesCreateForm from "../components/AdminCarriagesCreateForm.jsx";
import { SERVER_URL } from "../../../../SystemUtils/ServerConnectionConfiguration/ConnectionConfiguration.js";

function AdminCarriagesListPage() {
    const [messageApi, contextHolder] = message.useMessage();
    const [carriages, setCarriages] = useState([]);
    const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);

    const fetchCarriages = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${SERVER_URL}/Admin-API/get-passenger-carriages`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!res.ok) throw new Error('Не вдалося завантажити список вагонів');

            const data = await res.json();
            setCarriages(data);
        } catch (err) {
            messageApi.error(err.message);
        }
    };

    useEffect(() => {
        fetchCarriages();
    }, []);

    return (
        <Card className="adm-page-card">
            {contextHolder}
            <div className="adm-page-head">
                <div>
                    <h1 className="adm-page-title">Реєстр пасажирських вагонів</h1>
                    <p className="adm-page-subtitle">
                        Вагонний парк: тип, клас, місткість, оснащення та стан експлуатації
                        <span className="adm-count">{carriages.length}</span>
                    </p>
                </div>
                <Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => setIsCreateModalVisible(true)}>
                    Додати вагон
                </Button>
            </div>

            <AdminCarriagesTable carriages={carriages} fetchCarriages={fetchCarriages} />

            <AdminCarriagesCreateForm
                fetchCarriages={fetchCarriages}
                isCreateModalVisible={isCreateModalVisible}
                setIsCreateModalVisible={setIsCreateModalVisible}
            />
        </Card>
    );
}

export default AdminCarriagesListPage;