import { Button, Popconfirm, Form, Input, message, Table, Space, Tooltip } from "antd";
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { SearchOutlined, EditOutlined, DeleteOutlined, CheckOutlined, CloseOutlined, RightOutlined } from "@ant-design/icons";
import { SERVER_URL } from "../../../../SystemUtils/ServerConnectionConfiguration/ConnectionConfiguration.js";

// Дата відправлення у вигляді «14 лют. 2025» + день тижня (лише відображення)
const formatRaceDate = (date) => {
    const value = new Date(date);
    return {
        day: value.toLocaleDateString('uk-UA', { day: 'numeric', month: 'short', year: 'numeric' }),
        weekday: value.toLocaleDateString('uk-UA', { weekday: 'long' }),
    };
};

function AdminTrainRacesTable({ races, fetchRaces }) {
    const [messageApi, contextHolder] = message.useMessage();
    const [updateForm] = Form.useForm();
    const [editingKey, setEditingKey] = useState('');
    const navigate = useNavigate();

    const isEdited = (record) => record.id === editingKey;

    const saveUpdate = async (id) => {
        try {
            const row = await updateForm.validateFields();
            const token = localStorage.getItem('token');
            // Використовуємо PATCH як у вашому оригіналі
            const res = await fetch(`${SERVER_URL}/Admin-API/update-train-race-price-coefficient/${id}?train_race_coefficient=${row.train_race_coefficient}`, {
                method: 'PATCH',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!res.ok) throw new Error('Помилка при оновленні коефіцієнта');

            messageApi.success(`Рейс ${id} оновлено`);
            setEditingKey('');
            fetchRaces();
        } catch (err) {
            messageApi.error(err.message);
        }
    };

    const handleDelete = async (id) => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${SERVER_URL}/Admin-API/delete-train-race/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error("Помилка при видаленні");
            messageApi.success(`Рейс ${id} видалено`);
            fetchRaces();
        } catch (err) {
            messageApi.error(err.message);
        }
    };

    const columns = [
        {
            title: 'ID рейсу',
            dataIndex: 'id',
            key: 'id',
            width: 190,
            fixed: 'left',
            filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
                <div style={{ padding: 8 }}>
                    <Input
                        placeholder="ID рейсу"
                        value={selectedKeys[0]}
                        onChange={e => setSelectedKeys(e.target.value ? [e.target.value] : [])}
                        onPressEnter={() => confirm()}
                        style={{ marginBottom: 8, display: 'block' }}
                    />
                    <Space>
                        <Button type="primary" onClick={() => confirm()} size="small" style={{ width: 80 }}>Пошук</Button>
                        <Button onClick={() => clearFilters()} size="small" style={{ width: 80 }}>Скинути</Button>
                    </Space>
                </div>
            ),
            filterIcon: (filtered) => <SearchOutlined style={{ color: filtered ? '#0052cc' : undefined }} />,
            onFilter: (value, record) => record.id.toString().includes(value),
            render: (id) => <span className="adm-code">{id}</span>
        },
        {
            title: 'Дата відправлення',
            dataIndex: 'departure_date',
            width: 180,
            render: (date) => {
                const { day, weekday } = formatRaceDate(date);
                return (
                    <span className="adm-date">
                        <span className="adm-date-day">{day}</span>
                        <span className="adm-date-weekday">{weekday}</span>
                    </span>
                );
            }
        },
        {
            title: 'Коефіцієнт рейсу',
            dataIndex: 'train_race_coefficient',
            width: 150,
            render: (_, record) => isEdited(record) ? (
                <Form.Item name="train_race_coefficient" style={{ margin: 0 }}>
                    <Input type="number" step="0.1" />
                </Form.Item>
            ) : (
                <span className="adm-number">×{record.train_race_coefficient}</span>
            ),
        },
        {
            title: "Деталізація",
            width: 190,
            align: 'center',
            render: (_, record) => (
                <Button size="small" className="adm-link-btn" onClick={() => navigate(`/admin/${record.id}/info`)}>
                    Розклад і склад <RightOutlined />
                </Button>
            )
        },
        {
            title: 'Дії',
            fixed: 'right',
            width: 100,
            align: 'center',
            render: (_, record) => isEdited(record) ? (
                <Space size={6}>
                    <Tooltip title="Зберегти"><Button type="primary" size="small" className="adm-icon-btn" icon={<CheckOutlined />} onClick={() => saveUpdate(record.id)} /></Tooltip>
                    <Tooltip title="Скасувати"><Button size="small" className="adm-icon-btn" icon={<CloseOutlined />} onClick={() => setEditingKey('')} /></Tooltip>
                </Space>
            ) : (
                <Space size={6}>
                    <Tooltip title="Редагувати"><Button size="small" className="adm-icon-btn" icon={<EditOutlined />} onClick={() => {
                        updateForm.setFieldsValue({ ...record });
                        setEditingKey(record.id);
                    }} /></Tooltip>
                    <Popconfirm title="Видалити цей рейс?" okText="Видалити" cancelText="Ні" okButtonProps={{ danger: true }} onConfirm={() => handleDelete(record.id)}>
                        <Tooltip title="Видалити"><Button size="small" danger className="adm-icon-btn" icon={<DeleteOutlined />} /></Tooltip>
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <>
            {contextHolder}
            <Form form={updateForm} component={false}>
                <Table
                    dataSource={races}
                    columns={columns}
                    rowKey="id"
                    size="middle"
                    scroll={{ x: 800 }}
                    rowClassName={(_, index) => (index % 2 === 0 ? 'table-row-light' : 'table-row-dark')}
                    pagination={{ pageSize: 10 }}
                />
            </Form>
        </>
    );
}

export default AdminTrainRacesTable;