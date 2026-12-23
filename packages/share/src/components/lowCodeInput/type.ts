import {TBasicComponentConfig, TransformedComponentConfig} from "../type";

// 用户输入框组件属性
export interface IInputComponentProps {
    id: string;
    title: string;
    placeholder: string;
    text: string;
    onUpdate: (value: string) => void;
}

// 转换成通用组件类型
export type TInputComponentConfig = TBasicComponentConfig<"input", IInputComponentProps>;

// 剔除可选属性
export type TInputComponentConfigResult = TransformedComponentConfig<IInputComponentProps>;

// 用户输入框组件默认值
export const inputComponentDefaultConfig: TInputComponentConfigResult = {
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
    placeholder: {
        value: "请输入内容...",
        defaultValue: "请输入内容...",
        isHidden: false
    },
    text: {
        value: "",
        defaultValue: "",
        isHidden: false
    },
    onUpdate: {
        value: (value: string) => {},
        defaultValue: (value: string) => {},
        isHidden: false
    }
}