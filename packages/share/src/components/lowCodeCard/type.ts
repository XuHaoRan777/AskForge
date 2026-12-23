import {TBasicComponentConfig, TransformedComponentConfig} from "../type";
import {DEFAULT_CARD_PLACEHOLDER} from "../imagePlaceholder";

// 卡片组件的属性
export interface ICardComponentProps {
    id: string;
    title: string;
    description: string;
    coverImg: string;
}

// 转换成通用组件类型
export type TCardComponentConfig = TBasicComponentConfig<"card", ICardComponentProps>;

// 剔除可选属性
export type TCardComponentConfigResult = TransformedComponentConfig<ICardComponentProps>;

// 卡片属性的默认值
export const cardComponentDefaultConfig: TCardComponentConfigResult = {
    id: {
        value: "",
        defaultValue: "",
        isHidden: true,
    },
    title: {
        value: "卡片标题",
        defaultValue: "卡片标题",
        isHidden: false,
    },
    description: {
        value: "卡片内容",
        defaultValue: "卡片内容",
        isHidden: false,
    },
    coverImg: {
        value: DEFAULT_CARD_PLACEHOLDER,
        defaultValue: DEFAULT_CARD_PLACEHOLDER,
        isHidden: false,
    }
};
