import {TBasicComponentConfig, TransformedComponentConfig} from "../type";

// 文本组件的属性
export interface ITextComponentProps {
    id: string,
    title: string,
    size: "sm" | "base" | "lg" | "xl" | "xs",
}

// 转换成通用组件类型
export type TTextComponentConfig = TBasicComponentConfig<"titleText", ITextComponentProps>;

// 剔除可选属性
export type TTextComponentConfigResult = TransformedComponentConfig<ITextComponentProps>;

// 文本组件的默认值
export const textComponentDefaultConfig: TTextComponentConfigResult = {
    id: {
        value: "",
        defaultValue: "",
        isHidden: true,
    },
    title: {
        value: "标题内容",
        defaultValue: "标题内容",
        isHidden: false,
    },
    size: {
        value: "base",
        defaultValue: "base",
        isHidden: false,
    },
}