import {TBasicComponentConfig, TransformedComponentConfig} from "../type";

// 视频组件的属性
export interface IVideoComponentProps {
    src: string
    poster: string
    autoPlay: boolean
    loop: boolean
    muted: boolean
    startTime: number
}

// 转换成通用组件类型
export type TVideoComponentConfig = TBasicComponentConfig<'video', IVideoComponentProps>;

// 剔除可选属性
export type TVideoComponentConfigResult = TransformedComponentConfig<IVideoComponentProps>;

// 视频配置属性的默认值
export const videoComponentDefaultConfig: TVideoComponentConfigResult = {
    autoPlay: {
        value: true,
        isHidden: true,
        defaultValue: false,
    },
    poster:{
        value: "",
        defaultValue: "",
        isHidden: false,
    },
    loop: {
        value: true,
        defaultValue: true,
        isHidden: false,
    },
    muted: {
        value: false,
        defaultValue: false,
        isHidden: false,
    },
    src: {
        value: "",
        defaultValue: "",
        isHidden: false,
    },
    startTime: {
        value: 0,
        defaultValue: 0,
        isHidden: false,
    }
}