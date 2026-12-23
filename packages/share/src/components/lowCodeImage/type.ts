import {TBasicComponentConfig, TransformedComponentConfig} from "../type";
import {generateUUID} from "../../utils/IdUtil";
import {DEFAULT_IMAGE_PLACEHOLDER} from "../imagePlaceholder";

// 图片组件的属性
export interface IImageComponentProps {
    id: string;
    url: string;
    name: string;
    height: string | number;
    handleClicked: "open-url" | "none";
    fit:
        | "contain"
        | "cover"
        | "fill"
        | "none"
        | "scale-down"
        | "initial"
        | "revert"
        | "unset";
    link?: string;
}

// 转换成通用组件类型
export type TImageComponentConfig = TBasicComponentConfig<"image", IImageComponentProps>;

// 剔除可选属性
export type TImageComponentConfigResult = TransformedComponentConfig<IImageComponentProps>;

// 图片属性的默认值
export const defaultImageInfo: IImageComponentProps = {
    id: generateUUID(26),
    url: DEFAULT_IMAGE_PLACEHOLDER,
    name: "图片名称",
    height: 200,
    handleClicked: "open-url",
    fit: "cover",
    link: "https://www.google.com",
};

// 图片配置属性的值
export const imageComponentDefaultConfig: TImageComponentConfigResult = {
    id: {
        value: "",
        defaultValue: "",
        isHidden: true,
    },
    name: {
        value: "图片名称",
        defaultValue: "图片名称",
        isHidden: false,
    },
    height: {
        value: 200,
        defaultValue: 200,
        isHidden: false,
    },
    fit: {
        value: "cover",
        defaultValue: "cover",
        isHidden: false,
    },
    handleClicked: {
        value: "open-url",
        defaultValue: "open-url",
        isHidden: false,
    },
    link: {
        value: "https://www.google.com",
        defaultValue: "https://www.google.com",
        isHidden: false,
    },
    url: {
        value: DEFAULT_IMAGE_PLACEHOLDER,
        defaultValue: DEFAULT_IMAGE_PLACEHOLDER,
        isHidden: false,
    }
};
