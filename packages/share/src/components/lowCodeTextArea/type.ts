import {TBasicComponentConfig, TransformedComponentConfig} from "../type";

// 用户输入框组件属性
export interface ITextAreaComponentProps {
    id: string;
    title: string;
    placeholder: string;
    text: string;
    onUpdate: (value: string) => void;
}

// 转换成通用组件类型
export type TTextAreaComponentConfig = TBasicComponentConfig<"textArea", ITextAreaComponentProps>;

// 剔除可选属性
export type TTextAreaComponentConfigResult = TransformedComponentConfig<ITextAreaComponentProps>;

// 用户输入框组件默认值
export const textAreaComponentDefaultConfig: TTextAreaComponentConfigResult = {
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