import React, { useState } from "react";
import { Button, Form, Input, message, Popconfirm, Table, Space, InputNumber, Switch, Select, Tooltip } from "antd";
import { SearchOutlined, EditOutlined, DeleteOutlined, CheckOutlined, CloseOutlined } from "@ant-design/icons";
import { CARRIAGE_TYPE_OPTIONS, CARRIAGE_QUALITY_CLASS_OPTIONS, CARRIAGE_MANUFACTURER_OPTIONS } from "./AdminCarriagesEnums.js";
import { enumOptions } from "../../GeneralComponents/EnumOptionConvertion.jsx";
import { SERVER_URL } from "../../../../SystemUtils/ServerConnectionConfiguration/ConnectionConfiguration.js";

function AdminCarriagesTable({ carriages, fetchCarriages }) {
    const [messageApi, contextHolder] = message.useMessage();
    const [updateForm] = Form.useForm();
    const [editingKey, setEditingKey] = useState('');

    const isEdited = (record) => record.id === editingKey;

    const saveUpdate = async (id) => {
        try {
            const token = localStorage.getItem('token');
            const row = await updateForm.validateFields();
            const original = carriages.find(c => c.id === id);
            const updated = { ...original, ...row };

            const response = await fetch(`${SERVER_URL}/Admin-API/update-passenger-carriage/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(updated)
            });

            if (!response.ok) throw new Error('Помилка при оновленні даних вагона');

            messageApi.success(`Вагон ${id} успішно оновлено`);
            setEditingKey('');
            fetchCarriages();
        } catch (err) {
            messageApi.error(err.message);
        }
    };

    const handleDelete = async (id) => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${SERVER_URL}/Admin-API/delete-passenger-carriage/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!response.ok) throw new Error("Не вдалося видалити вагон");

            messageApi.success(`Вагон ${id} видалено з бази`);
            fetchCarriages();
        } catch (err) {
            messageApi.error(err.message);
        }
    };

    const renderBoolean = (val) => val
        ? <span className="adm-flag adm-flag--on" title="Так"><CheckOutlined /></span>
        : <span className="adm-flag" title="Ні">—</span>;

    const columns = [
        {
            title: 'ID Вагона',
            dataIndex: 'id',
            key: 'id',
            fixed: 'left',
            width: 120,
            filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
                <div style={{ padding: 8 }}>
                    <Input
                        placeholder="Пошук за ID"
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
            onFilter: (value, record) => record.id.toString().includes(value),
            render: (id) => <span className="adm-code">{id}</span>
        },
        {
            title: 'Тип',
            dataIndex: 'type_of',
            width: 140,
            render: (val, record) => isEdited(record) ? (
                <Form.Item name="type_of" style={{ margin: 0 }}>
                    <Select size="small" style={{ width: '100%' }}>
                        {enumOptions(CARRIAGE_TYPE_OPTIONS)}
                    </Select>
                </Form.Item>
            ) : <span className="adm-cell-text adm-carriage-type">{CARRIAGE_TYPE_OPTIONS[val] || '—'}</span>
        },
        {
            title: 'Клас',
            dataIndex: 'quality_class',
            width: 100,
            align: 'center',
            render: (val, record) => isEdited(record) ? (
                <Form.Item name="quality_class" style={{ margin: 0 }}>
                    <Select size="small" style={{ width: '100%' }}>
                        {enumOptions(CARRIAGE_QUALITY_CLASS_OPTIONS)}
                    </Select>
                </Form.Item>
            ) : <span className={`adm-class-badge adm-class-badge--${CARRIAGE_QUALITY_CLASS_OPTIONS[val]}`}>{CARRIAGE_QUALITY_CLASS_OPTIONS[val]}</span>
        },
        {
            title: 'Місць',
            dataIndex: 'capacity',
            width: 90,
            align: 'center',
            render: (val, record) => isEdited(record) ? (
                <Form.Item name="capacity" style={{ margin: 0 }}>
                    <InputNumber className="custom-number-input" size="small" style={{ width: '100%' }} />
                </Form.Item>
            ) : <span className="adm-number">{val}</span>
        },
        {
            title: 'Виробник',
            dataIndex: 'manufacturer',
            width: 140,
            render: (val, record) => isEdited(record) ? (
                <Form.Item name="manufacturer" style={{ margin: 0 }}>
                    <Select size="small" style={{ width: '100%' }}>
                        {enumOptions(CARRIAGE_MANUFACTURER_OPTIONS)}
                    </Select>
                </Form.Item>
            ) : (CARRIAGE_MANUFACTURER_OPTIONS[val]
                ? <span className="adm-chip">{CARRIAGE_MANUFACTURER_OPTIONS[val]}</span>
                : <span className="adm-muted">—</span>)
        },
        {
            title: 'Рік',
            dataIndex: 'production_year',
            width: 100,
            render: (val, record) => isEdited(record) ? (
                <Form.Item name="production_year" style={{ margin: 0 }}>
                    <InputNumber className="custom-number-input" size="small" style={{ width: '100%' }} min={1950} max={2026} />
                </Form.Item>
            ) : (val ? <span className="adm-cell-text">{val}</span> : <span className="adm-muted">—</span>)
        },
        {
            title: 'Конд.',
            dataIndex: 'air_conditioning',
            width: 80,
            align: 'center',
            render: (val, record) => isEdited(record) ? (
                <Form.Item name="air_conditioning" valuePropName="checked" style={{ margin: 0 }}>
                    <Switch size="small" />
                </Form.Item>
            ) : renderBoolean(val)
        },
        {
            title: 'Інклюзив.',
            dataIndex: 'is_inclusive',
            width: 100,
            align: 'center',
            render: (val, record) => isEdited(record) ? (
                <Form.Item name="is_inclusive" valuePropName="checked" style={{ margin: 0 }}>
                    <Switch size="small" />
                </Form.Item>
            ) : renderBoolean(val)
        },
        {
            title: 'В експлуатації',
            dataIndex: 'in_current_use',
            width: 145,
            align: 'center',
            render: (val, record) => isEdited(record) ? (
                <Form.Item name="in_current_use" valuePropName="checked" style={{ margin: 0 }}>
                    <Switch size="small" />
                </Form.Item>
            ) : (val
                ? <span className="adm-chip adm-chip--green"><span className="adm-status-dot" />Активний</span>
                : <span className="adm-chip adm-chip--red"><span className="adm-status-dot" />Ремонт / депо</span>)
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
                    <Popconfirm title="Видалити вагон з бази?" okText="Видалити" cancelText="Ні" okButtonProps={{ danger: true }} onConfirm={() => handleDelete(record.id)}>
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
                    dataSource={carriages}
                    columns={columns}
                    rowKey="id"
                    size="middle"
                    scroll={{ x: 1100 }}
                    pagination={{ pageSize: 10, showSizeChanger: false }}
                    rowClassName={(_, index) => (index % 2 === 0 ? 'table-row-light' : 'table-row-dark')}
                />
            </Form>
        </div>
    );
}

export default AdminCarriagesTable;