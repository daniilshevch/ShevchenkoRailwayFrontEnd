import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button, message, Card } from 'antd';
import { PlusOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import AdminTrainRacesTable from "../../components/AdminTrainRacesTable.jsx";
import AdminTrainRacesCreateForm from "../../components/AdminTrainRacesCreateForm.jsx";
import { useNavigate } from "react-router-dom";
import changeTrainRouteIdIntoUkrainian
    from "../../../../../SystemUtils/InterpreterMethodsAndDictionaries/TrainRoutesDictionary.js";
import { SERVER_URL } from "../../../../../SystemUtils/ServerConnectionConfiguration/ConnectionConfiguration.js";

function AdminTrainRacesListPage() {
    const [messageApi, contextHolder] = message.useMessage();
    const [races, setRaces] = useState([]);
    const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);
    const { train_route_id } = useParams();
    const navigate = useNavigate();

    const fetchRaces = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${SERVER_URL}/Admin-API/get-races-for-train-route/${train_route_id}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!res.ok) throw new Error(`Помилка ${res.status}: Не вдалося завантажити рейси`);

            const data = await res.json();
            setRaces(data);
        } catch (err) {
            messageApi.error(err.message);
        }
    };

    useEffect(() => {
        fetchRaces();
    }, [train_route_id]);

    return (
        <Card className="adm-page-card">
            {contextHolder}
            <div className="adm-page-head">
                <div className="adm-page-head-main">
                    <Button className="adm-back-btn" icon={<ArrowLeftOutlined />} onClick={() => navigate("/admin/train-routes-list")} aria-label="До маршрутів" />
                    <div>
                        <h1 className="adm-page-title">
                            Рейси маршруту <span className="adm-train-pill adm-train-pill--lg">{changeTrainRouteIdIntoUkrainian(train_route_id)}</span>
                        </h1>
                        <p className="adm-page-subtitle">
                            Дати курсування та коефіцієнти рейсів
                            <span className="adm-count">{races.length}</span>
                        </p>
                    </div>
                </div>
                <Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => setIsCreateModalVisible(true)}>
                    Додати рейс
                </Button>
            </div>
            <AdminTrainRacesTable races={races} fetchRaces={fetchRaces} />
            <AdminTrainRacesCreateForm
                train_route_id={train_route_id}
                fetchRaces={fetchRaces}
                isCreateModalVisible={isCreateModalVisible}
                setIsCreateModalVisible={setIsCreateModalVisible}
            />
        </Card>
    );
}

export default AdminTrainRacesListPage;