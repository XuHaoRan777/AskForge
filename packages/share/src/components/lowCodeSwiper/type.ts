import {defaultImageInfo, IImageComponentProps} from "../lowCodeImage";
import {TBasicComponentConfig, TransformedComponentConfig} from "../type";

// 轮播图组件属性
export interface ISwiperComponentProps {
    id: string;
    interval: number;
    autoPlay: boolean;
    images: IImageComponentProps[];
    showIndicators: boolean;
    dotPosition:  "bottom" | "top" | "left" | "right";
}

// 转换成通用组件类型
export type TSwiperComponentConfig = TBasicComponentConfig<"swiper", ISwiperComponentProps>;

// 删除可选属性
export type TSwiperComponentConfigResult = TransformedComponentConfig<ISwiperComponentProps>;

// 图片配置属性的值
export const swiperComponentDefaultConfig: TSwiperComponentConfigResult = {
    id: {
        value: "",
        defaultValue: "",
        isHidden: true,
    },
    interval: {
        value: 2000,
        defaultValue: 2000,
        isHidden: false,
    },
    autoPlay: {
        value: true,
        defaultValue: true,
        isHidden: false,
    },
    images: {
        value: [defaultImageInfo],
        defaultValue: [defaultImageInfo],
        isHidden: false,
    },
    showIndicators: {
        value: true,
        defaultValue: true,
        isHidden: false,
    },
    dotPosition: {
        value: "bottom",
        defaultValue: "bottom",
        isHidden: false,
    },
}