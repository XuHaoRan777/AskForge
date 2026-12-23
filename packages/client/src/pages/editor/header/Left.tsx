import { ChangeEvent, useState, useEffect } from "react";
import { Input, Space } from "antd";
import { useStorePage } from "../../../hooks";
import { CheckOutlined, EditOutlined } from "@ant-design/icons";
import {observer} from "mobx-react-lite";

const Left = observer(() => {
    const { store:storePage, setPageTitle } = useStorePage(); // 获取 setPageTitle 方法
    const [isEditState, setIsEditState] = useState(false);
    const [inputValue, setInputValue] = useState(storePage.title); // 本地状态来存储输入的值

    // 更新 title 的方法
    const handleEdit = (event: ChangeEvent<HTMLInputElement>) => {
        const newValue = event.target.value;
        setInputValue(newValue); // 更新本地输入值
    };

    useEffect(() => {
        setInputValue(storePage.title); // 当 storePage.title 变化时，更新 inputValue
    }, [storePage.title]);

    // 确认按钮方法
    const handleConfirm = () => {
        setPageTitle(inputValue); // 提交修改，更新 storePage.title
        setIsEditState(false); // 退出编辑状态
    };

    // 标题的样式和按钮点击方法
    const publicProps = {
        className: "cursor-pointer ml-1 hover:bg-gray-100 p-2 rounded-full",
        onClick: () => setIsEditState(!isEditState),
    };

    // 判断是编辑状态还是展示状态
    if (isEditState) {
        return (
            <Space className="!flex min-w-0 [&>.ant-space-item:first-child]:min-w-0">
                <Input
                    value={inputValue}
                    onChange={handleEdit}
                    onBlur={handleConfirm} // 失去焦点时确认修改
                    autoFocus
                />
                <CheckOutlined {...publicProps} onClick={handleConfirm} />
            </Space>
        );
    } else {
        return (
            <Space className="!flex min-w-0 [&>.ant-space-item:first-child]:min-w-0">
                <h1 className={"!m-0 max-w-48 truncate !text-sm font-medium leading-6 text-slate-500"} title={storePage.title}>{storePage.title}</h1>
                <EditOutlined {...publicProps} />
            </Space>
        );
    }
});

export default Left;
