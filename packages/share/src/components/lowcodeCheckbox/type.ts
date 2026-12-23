import {TBasicComponentConfig, TransformedComponentConfig} from "../type";
import {generateUUID} from "../../utils/IdUtil";

// 复选框组件的属性
export interface ICheckBoxComponentProps {
    id: string;
    title: string;
    defaultChecked: string[];
    options: {
        id: string;
        value: string;
    }[];
    onUpdate: (value: any[]) => void;
}

// 转换成通用组件类型
export type TCheckboxComponentConfig = TBasicComponentConfig<"checkbox", ICheckBoxComponentProps>;

// 剔除可选属性
export type TCheckboxComponentConfigResult = TransformedComponentConfig<ICheckBoxComponentProps>;

// 默认选项
export const defaultCheckbox = {
    id: generateUUID(26),
    value: "选项1",
};

// 复选框组件默认值
export const checkboxComponentDefaultConfig: TCheckboxComponentConfigResult = {
    id: {
        value: "",
        defaultValue: "",
        isHidden: true
    },
    title: {
        value: "请输入标题...:",
        defaultValue: "请输入标题...:",
        isHidden: false
    },
    defaultChecked: {
        value: [],
        defaultValue: [],
        isHidden: false
    },
    options: {
        value: [defaultCheckbox],
        defaultValue: [defaultCheckbox],
        isHidden: false
    },
    onUpdate: {
        value: value => {},
        defaultValue: value => {},
        isHidden: false
    }
}