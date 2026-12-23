import {TBasicComponentConfig, TransformedComponentConfig} from "../type";

// 二维码组件的属性
export interface IQrCodeComponentProps {
    id: string;
    value: string; // 二维码内容
    size: number; // 二维码大小
    color: string; // 二维码颜色
    bgColor: string; // 背景颜色
    bordered: boolean; // 是否有边框
    errorLevel: "L" | "M" | "Q" | "H"; // 容错级别
    icon: string; // 图标
    iconSize: number; // 图标大小
}

// 转换成通用组件类型
export type TQrCodeComponentConfig = TBasicComponentConfig<"qrcode", IQrCodeComponentProps>;

// 剔除可选属性
export type TQrCodeComponentConfigResult = TransformedComponentConfig<IQrCodeComponentProps>;

// 二维码组件的默认值
export const qrCodeComponentDefaultConfig: TQrCodeComponentConfigResult = {
    id: {
        value: "",
        defaultValue: "",
        isHidden: true,
    },
    value: {
        value: "https://www.google.com",
        defaultValue: "https://www.google.com",
        isHidden: false,
    },
    size: {
        value: 160,
        defaultValue: 160,
        isHidden: false,
    },
    color: {
        value: "#000",
        defaultValue: "#000",
        isHidden: false,
    },
    bgColor: {
        value: "#FFFFFF00",
        defaultValue: "#FFFFFF00",
        isHidden: false,
    },
    bordered: {
        value: true,
        defaultValue: true,
        isHidden: false,
    },
    errorLevel: {
        value: "M",
        defaultValue: "M",
        isHidden: false,
    },
    icon: {
        value: "",
        defaultValue: "",
        isHidden: false,
    },
    iconSize: {
        value: 40,
        defaultValue: 40,
        isHidden: false,
    },
}


