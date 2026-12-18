import React, { useState } from "react";
import { Button, Form, Input, message, Popconfirm, Table, Space, Select, Tooltip } from "antd";
import { SearchOutlined, EditOutlined, DeleteOutlined, EnvironmentOutlined, CheckOutlined, CloseOutlined } from "@ant-design/icons";
import { STATION_TYPE_OPTIONS, REGION_OPTIONS } from "./AdminStationsEnums.js";
import { enumOptions } from "../../GeneralComponents/EnumOptionConvertion.jsx";
import {
    stationTitleIntoUkrainian
} from "../../../../SystemUtils/InterpreterMethodsAndDictionaries/StationsDictionary.js";
import { SERVER_URL } from "../../../../SystemUtils/ServerConnectionConfiguration/ConnectionConfiguration.js";

// Колір і короткий підпис типу станції (лише для відображення в таблиці)
const STATION_TYPE_VIEW = {
    0: { label: 'Вантажно-пасажирська', className: 'adm-chip--blue' },
    1: { label: 'Пасажирська', className: 'adm-chip--green' },
    2: { label: 'Вантажна', className: 'adm-chip--gold' }
};

function AdminStationsTable({ stations, fetchStations }) {
    const [messageApi, contextHolder] = message.useMessage();
    const [updateForm] = Form.useForm();
    const [editingKey, setEditingKey] = useState('');

    const isEdited = (record) => record.id === editingKey;

    const saveUpdate = async (id) => {
        try {
            const token = localStorage.getItem('token');
            const row = await updateForm.validateFields();
            const original = stations.find(s => s.id === id);
            const updated = { ...original, ...row };

            const response = await fetch(`${SERVER_URL}/Admin-API/update-station/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(updated)
            });

            if (!response.ok) throw new Error('Помилка при оновленні станції');

            messageApi.success(`Станцію ${updated.title} оновлено`);
            setEditingKey('');
            fetchStations();
        } catch (err) {
            messageApi.error(err.message);
        }
    };

    const handleDelete = async (id) => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${SERVER_URL}/Admin-API/delete-station/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!response.ok) throw new Error("Не вдалося видалити станцію");

            messageApi.success(`Станцію видалено`);
            fetchStations();
        } catch (err) {
            messageApi.error(err.message);
        }
    };

    const columns = [
        {
            title: 'ID',
            dataIndex: 'id',
            key: 'id',
            width: 90,
            fixed: 'left',
            render: (text) => <span className="adm-code">{text}</span>
        },
        {
            title: 'Назва',
            dataIndex: 'title',
            key: 'title',
            width: 220,
            filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
                <div style={{ padding: 8 }}>
                    <Input
                        placeholder="Пошук назви"
                        value={selectedKeys[0]}
                        onChange={e => setSelectedKeys(e.target.value ? [e.target.value] : [])}
                        onPressEnter={() => confirm()}
                        style={{ marginBottom: 8, display: 'block' }}
                    />
                    <Space>
                        <Button type="primary" onClick={() => confirm()} size="small" style={{ width: 80 }}>ОК</Button>
                        <Button onClick={() => clearFilters()} size="small" style={{ width: 80 }}>Скинути</Button>
                    </Space>
                </div>
            ),
            filterIcon: (filtered) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
            onFilter: (value, record) => record.title.toLowerCase().includes(value.toLowerCase()),
            render: (text, record) => isEdited(record) ? (
                <Form.Item name="title" style={{ margin: 0 }} rules={[{ required: true }]}>
                    <Input size="small" />
                </Form.Item>
            ) : (
                <span className="adm-station">
                    <span className="adm-station-dot" />
                    <span className="adm-station-names">
                        <span>{stationTitleIntoUkrainian(text)}</span>
                        <span className="adm-station-latin">{text}</span>
                    </span>
                </span>
            )
        },
        {
            title: 'Тип',
            dataIndex: 'type_of',
            width: 190,
            render: (val, record) => isEdited(record) ? (
                <Form.Item name="type_of" style={{ margin: 0 }}>
                    <Select size="small">{enumOptions(STATION_TYPE_OPTIONS)}</Select>
                </Form.Item>
            ) : (STATION_TYPE_VIEW[val]
                ? <span className={`adm-chip ${STATION_TYPE_VIEW[val].className}`}>{STATION_TYPE_VIEW[val].label}</span>
                : <span className="adm-muted">—</span>)
        },
        {
            title: 'Область',
            dataIndex: 'region',
            width: 170,
            render: (val, record) => isEdited(record) ? (
                <Form.Item name="region" style={{ margin: 0 }}>
                    <Select size="small" showSearch filterOption={(input, option) => option.children.toLowerCase().includes(input.toLowerCase())}>
                        {enumOptions(REGION_OPTIONS)}
                    </Select>
                </Form.Item>
            ) : (REGION_OPTIONS[val]
                ? <span className="adm-cell-text">{REGION_OPTIONS[val]} <span className="adm-muted">обл.</span></span>
                : <span className="adm-muted">—</span>)
        },
        {
            title: 'Філія (Залізниця)',
            dataIndex: 'railway_branch_title',
            width: 180,
            render: (text, record) => isEdited(record) ? (
                <Form.Item name="railway_branch_title" style={{ margin: 0 }} rules={[{ required: true }]}>
                    <Input size="small" />
                </Form.Item>
            ) : (text ? <span className="adm-chip">{text}</span> : <span className="adm-muted">—</span>)
        },
        {
            title: 'Локація / Адреса',
            dataIndex: 'location',
            width: 200,
            render: (text, record) => isEdited(record) ? (
                <Form.Item name="location" style={{ margin: 0 }}>
                    <Input size="small" />
                </Form.Item>
            ) : (text
                ? <span className="adm-location"><EnvironmentOutlined /><span>{text}</span></span>
                : <span className="adm-muted">—</span>)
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
                    <Tooltip title="Змінити"><Button size="small" className="adm-icon-btn" icon={<EditOutlined />} onClick={() => {
                        updateForm.setFieldsValue({ ...record });
                        setEditingKey(record.id);
                    }} /></Tooltip>
                    <Popconfirm title="Видалити станцію?" okText="Видалити" cancelText="Ні" okButtonProps={{ danger: true }} onConfirm={() => handleDelete(record.id)}>
                        <Tooltip title="Видалити"><Button size="small" danger className="adm-icon-btn" icon={<DeleteOutlined />} /></Tooltip>
                    </Popconfirm>
                </Space>
            )
        }
    ];

    return (
        <div className="table-container">
            {contextHolder}
            <Form form={updateForm} component={false}>
                <Table
                    dataSource={stations}
                    columns={columns}
                    rowKey="id"
                    size="middle"
                    scroll={{ x: 1100 }}
                    pagination={{ pageSize: 15, showSizeChanger: false }}
                    rowClassName={(_, index) => (index % 2 === 0 ? 'table-row-light' : 'table-row-dark')}
                />
            </Form>
        </div>
    );
}

export default AdminStationsTable;