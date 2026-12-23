import {TBasicComponentConfig, TransformedComponentConfig} from "../type";
import {generateUUID} from "../../utils/IdUtil";

// 下拉框组件的属性
export interface ISelectComponentProps {
    id: string;
    title: string;              // 标题
    multiple: boolean;          // 是否多选
    maxCount: number;           // 多选时最大选择数量
    placeholder: string;        // 未选择时的提示
    filterable: boolean;        // 是否可搜索
    defaultSelected: string[] | string;  // 默认选中项
    options: {
        id: string;
        value: string;
    }[];
    onUpdate: (value: string | string[]) => void; // 选中变化回调
}

// 转换成通用组件类型
export type TSelectComponentConfig = TBasicComponentConfig<"select", ISelectComponentProps>;

// 剔除可选属性
export type TSelectComponentConfigResult = TransformedComponentConfig<ISelectComponentProps>;

// 默认选项
export const defaultSelectOption = {
    id: generateUUID(26),
    value: "选项1",
};

// 下拉框组件默认值
export const selectComponentDefaultConfig: TSelectComponentConfigResult = {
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
    multiple: {
        value: false,
        defaultValue: false,
        isHidden: false
    },
    maxCount: {
        value: 2,
        defaultValue: 2,
        isHidden: false
    },
    filterable: {
        value: false,
        defaultValue: false,
        isHidden: false
    },
    placeholder: {
        value: "请选择...",
        defaultValue: "请选择...",
        isHidden: false
    },
    defaultSelected: {
        value: [""],
        defaultValue: [""],
        isHidden: false
    },
    options: {
        value: [defaultSelectOption],
        defaultValue: [defaultSelectOption],
        isHidden: false
    },
    onUpdate: {
        value: value => {},
        defaultValue: value => {},
        isHidden: false
    }
}