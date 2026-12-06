import React from 'react';
import CarriageTypeAndQualityFilter from "../CarriageTypeAndQualityFilter/CarriageTypeAndQualityFilter.jsx";
import { Button, Popover, Checkbox } from "antd";
import { FilterOutlined, ReloadOutlined } from "@ant-design/icons";
import { useSearchParams } from 'react-router-dom';
import "./CarriageFilteringHeader.css";

function CarriageFilteringHeader({groupedSeats, initialSelectedTypes, initialSelectedSubtypes, onChange, onRefresh, isLoading})
{
    const [searchParams] = useSearchParams();
    const showCarriagesWithoutFreePlaces = searchParams.get("showFull") === "true";

    const handleShowCarriagesWithoutFreePlaces = (e) => {
        const isChecked = e.target.checked;
        onChange?.({
            queryParams: searchParams.getAll("type"),
            showCarriagesWithoutFreePlaces: isChecked
        });
    };

    return (
        <div className="carriage-filtering-toolbar">
            <div className="toolbar-left">
                <CarriageTypeAndQualityFilter
                    groupedSeats={groupedSeats}
                    initialSelectedTypes={initialSelectedTypes}
                    initialSelectedSubtypes={initialSelectedSubtypes}
                    onChange={onChange}
                />
            </div>

            <div className="toolbar-right">

                <Popover
                    content={
                        <div className="carriage-filters-popover">
                            <Checkbox
                                checked={showCarriagesWithoutFreePlaces}
                                onChange={handleShowCarriagesWithoutFreePlaces}
                            >
                                Без вільних місць
                            </Checkbox>
                        </div>
                    }
                    trigger="hover"
                    placement="bottomRight"
                >
                    <Button
                        icon={<FilterOutlined />}
                        className={`carriage-filter-btn${showCarriagesWithoutFreePlaces ? ' is-active' : ''}`}
                    >
                        Фільтри
                    </Button>
                </Popover>

                <Button
                    type="primary"
                    icon={<ReloadOutlined />}
                    className="carriage-refresh-btn"
                    onClick={onRefresh}
                    loading={isLoading}
                >Оновити дані</Button>
            </div>
        </div>
    )
}
export default CarriageFilteringHeader;