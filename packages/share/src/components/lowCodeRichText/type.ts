import {TBasicComponentConfig, TransformedComponentConfig} from "../type";

// 富文本组件的属性
export interface IRichTextComponentProps{
    content: string;
}

// 转换成通用组件类型
export type TRichTextComponentConfig = TBasicComponentConfig<"richText", IRichTextComponentProps>;

// 剔除可选属性
export type TRichTextComponentConfigResult = TransformedComponentConfig<IRichTextComponentProps>

// 富文本组件的默认值
export const richTextComponentDefaultConfig: TRichTextComponentConfigResult = {
    content: {
        value: "",
        defaultValue: "",
        isHidden: false,
    }
}