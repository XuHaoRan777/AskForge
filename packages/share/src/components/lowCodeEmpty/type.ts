import {TBasicComponentConfig, TransformedComponentConfig} from "../type";

// 空组件的属性
export interface IEmptyComponentProps {
    id: string;
    description: string; // 描述
    image: string; // 图片地址
    imageHeight?: number | undefined;
    imageWidth?: number | undefined;
    imageObjectFit:
        | "contain"
        | "cover"
        | "fill"
        | "none"
        | "scale-down"
        | "initial"
        | "revert"
        | "unset";
}

// 转换成通用组件类型
export type TEmptyComponentConfig = TBasicComponentConfig<"empty", IEmptyComponentProps>;

// 剔除可选属性
export type TEmptyComponentConfigResult = TransformedComponentConfig<IEmptyComponentProps>;

// 空组件的默认值
export const emptyComponentDefaultConfig: TEmptyComponentConfigResult = {
    id: {
        value: "",
        defaultValue: "",
        isHidden: true,
    },
    description: {
        value: "暂无数据",
        defaultValue: "暂无数据",
        isHidden: false,
    },
    image: {
        value: "",
        defaultValue: "",
        isHidden: false,
    },
    imageHeight: {
        value: 100,
        defaultValue: 100,
        isHidden: false,
    },
    imageWidth: {
        value: 100,
        defaultValue: 100,
        isHidden: false,
    },
    imageObjectFit: {
        value: "contain",
        defaultValue: "contain",
        isHidden: false,
    },
};