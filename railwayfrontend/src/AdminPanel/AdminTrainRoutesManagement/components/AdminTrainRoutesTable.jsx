import { Button, Form, Input, message, Popconfirm, Select, Switch, Table, Space, Tooltip } from "antd";
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { enumOptions, enumOptionsForStrings } from "../../GeneralComponents/EnumOptionConvertion.jsx";
import {
    ASSIGNMENT_TYPE_OPTIONS,
    FREQUENCY_TYPE_OPTIONS,
    RAILWAY_BRANCH_OPTIONS,
    SPEED_TYPE_OPTIONS,
    TRAIN_QUALITY_CLASS_OPTIONS,
    TRIP_TYPE_OPTIONS
} from "./AdminTrainRoutesEnums.js";
import {SearchOutlined, EditOutlined, DeleteOutlined, CheckOutlined, CloseOutlined, RightOutlined, StarFilled} from "@ant-design/icons";
import 'antd/dist/reset.css';
import changeTrainRouteIdIntoUkrainian
    from "../../../../SystemUtils/InterpreterMethodsAndDictionaries/TrainRoutesDictionary.js";
import changeTrainRouteBrandedNameIntoUkrainian
    from "../../../../SystemUtils/InterpreterMethodsAndDictionaries/TrainBrandedNamesDictionary.js";
import { SERVER_URL } from "../../../../SystemUtils/ServerConnectionConfiguration/ConnectionConfiguration.js";


function AdminTrainRoutesTable({ routes, fetchRoutes }) {
    const [messageApi, contextHolder] = message.useMessage();
    const [updateForm] = Form.useForm();
    const [editingKey, setEditingKey] = useState('');
    const navigate = useNavigate();

    const isEdited = (record) => record.id === editingKey;

    const saveUpdate = async (id) => {
        try {
            const row = await updateForm.validateFields();
            const token = localStorage.getItem('token');
            const updatedRoute = { ...routes.find(r => r.id === id), ...row };

            const res = await fetch(`${SERVER_URL}/Admin-API/update-train-route/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(updatedRoute),
            });

            if (!res.ok) throw new Error("Не вдалося оновити дані");

            messageApi.success(`Маршрут ${id} оновлено`);
            setEditingKey('');
            fetchRoutes();
        } catch (err) {
            messageApi.error(err.message);
        }
    };

    const handleDelete = async (id) => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${SERVER_URL}/Admin-API/delete-train-route/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error("Помилка при видаленні");
            messageApi.success("Видалено успішно");
            fetchRoutes();
        } catch (err) {
            messageApi.error(err.message);
        }
    };

    const columns = [
        {
            title: 'ID',
            dataIndex: 'id',
            key: 'id',
            filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
                <div style={{ padding: 8 }}>
                    <Input
                        placeholder="Пошук ID"
                        value={selectedKeys[0]}
                        onChange={e => setSelectedKeys(e.target.value ? [e.target.value] : [])}
                        onPressEnter={() => confirm()}
                        style={{ marginBottom: 8, display: 'block' }}
                    />
                    <Space>
                        <Button type="primary" onClick={() => confirm()} size="small" style={{ width: 90 }}>
                            Пошук
                        </Button>
                        <Button onClick={() => clearFilters()} size="small" style={{ width: 90 }}>
                            Скинути
                        </Button>
                    </Space>
                </div>
            ),
            filterIcon: (filtered) => (
                <SearchOutlined style={{ color: filtered ? '#0052cc' : undefined }} />
            ),
            onFilter: (value, record) =>
                record.id.toString().toLowerCase().includes(value.toLowerCase()),
            width: 110,
            fixed: 'left',
            render: (id) => <span className="adm-train-pill">{changeTrainRouteIdIntoUkrainian(id)}</span>
        },
        {
            title: 'Фірмова назва',
            dataIndex: 'branded_name',
            width: 190,
            ellipsis: true,
            render: (_, record) => isEdited(record) ?
                <Form.Item name="branded_name" style={{ margin: 0 }}><Input /></Form.Item> :
                (changeTrainRouteBrandedNameIntoUkrainian(record.branded_name)
                    ? <span className="adm-branded-name">{changeTrainRouteBrandedNameIntoUkrainian(record.branded_name)}</span>
                    : <span className="adm-muted">—</span>)
        },
        {
            title: 'Філія',
            dataIndex: 'railway_branch_title',
            width: 180,
            render: (_, record) => isEdited(record) ?
                <Form.Item name="railway_branch_title" style={{ margin: 0 }}><Select>{enumOptionsForStrings(RAILWAY_BRANCH_OPTIONS)}</Select></Form.Item> :
                <span className="adm-chip">{RAILWAY_BRANCH_OPTIONS[record.railway_branch_title]}</span>
        },
        {
            title: 'Клас',
            dataIndex: 'quality_class',
            width: 100,
            render: (_, record) => isEdited(record) ?
                <Form.Item name="quality_class" style={{ margin: 0 }}><Select>{enumOptions(TRAIN_QUALITY_CLASS_OPTIONS)}</Select></Form.Item> :
                <span className={`adm-class-badge adm-class-badge--${TRAIN_QUALITY_CLASS_OPTIONS[record.quality_class]}`}>{TRAIN_QUALITY_CLASS_OPTIONS[record.quality_class]}</span>
        },
        {
            title: 'Коефіцієнт',
            dataIndex: 'train_route_coefficient',
            width: 100,
            render: (_, record) => isEdited(record) ?
                <Form.Item name="train_route_coefficient" style={{ margin: 0 }}><Input type="number" step="0.1"/></Form.Item> :
                <span className="adm-number">×{record.train_route_coefficient}</span>
        },
        {
            title: 'Тип подорожі',
            dataIndex: 'trip_type',
            width: 200,
            render: (_, record) => isEdited(record) ?
                <Form.Item name="trip_type" style={{ margin: 0 }}><Select>{enumOptions(TRIP_TYPE_OPTIONS)}</Select></Form.Item> :
                <span className="adm-cell-text">{TRIP_TYPE_OPTIONS[record.trip_type]}</span>
        },
        {
            title: 'Швидкість',
            dataIndex: 'speed_type',
            width: 150,
            render: (_, record) => isEdited(record) ?
                <Form.Item name="speed_type" style={{ margin: 0 }}><Select>{enumOptions(SPEED_TYPE_OPTIONS)}</Select></Form.Item> :
                <span className={`adm-chip adm-chip--speed-${record.speed_type}`}>{SPEED_TYPE_OPTIONS[record.speed_type]}</span>
        },
        {
            title: 'Частота',
            dataIndex: 'frequency_type',
            width: 150,
            render: (_, record) => isEdited(record) ?
                <Form.Item name="frequency_type" style={{ margin: 0 }}><Select>{enumOptions(FREQUENCY_TYPE_OPTIONS)}</Select></Form.Item> :
                <span className="adm-cell-text">{FREQUENCY_TYPE_OPTIONS[record.frequency_type]}</span>
        },
        {
            title: 'Призначення',
            dataIndex: 'assignment_type',
            width: 150,
            render: (_, record) => isEdited(record) ?
                <Form.Item name="assignment_type" style={{ margin: 0 }}><Select>{enumOptions(ASSIGNMENT_TYPE_OPTIONS)}</Select></Form.Item> :
                <span className="adm-cell-text adm-muted">{ASSIGNMENT_TYPE_OPTIONS[record.assignment_type]}</span>
        },
        {
            title: 'Фірмовий',
            dataIndex: 'is_branded',
            width: 100,
            align: 'center',
            render: (_, record) => isEdited(record) ?
                <Form.Item name="is_branded" valuePropName="checked" style={{ margin: 0 }}><Switch size="small" /></Form.Item> :
                (record.is_branded
                    ? <span className="adm-chip adm-chip--gold"><StarFilled /> Так</span>
                    : <span className="adm-muted">Ні</span>)
        },
        {
            title: 'Рейси',
            width: 110,
            align: 'center',
            render: (_, record) => <Button size="small" className="adm-link-btn" onClick={() => navigate(`/admin/${record.id}/train-races-list`)}>Рейси <RightOutlined /></Button>
        },
        {
            title: 'Дії',
            fixed: 'right', // Залишається справа при скролі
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
                    <Popconfirm title="Видалити?" okText="Видалити" cancelText="Ні" okButtonProps={{ danger: true }} onConfirm={() => handleDelete(record.id)}>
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
                    dataSource={routes}
                    columns={columns}
                    rowKey="id"
                    size="middle"
                    scroll={{ x: 1700 }} // Вмикає горизонтальний скрол (сума ширини всіх колонок)
                    pagination={{ pageSize: 8, showSizeChanger: false }}
                    rowClassName={(_, index) => index % 2 === 0 ? 'table-row-light' : 'table-row-dark'}
                />
            </Form>
        </div>
    );
}

export default AdminTrainRoutesTable;