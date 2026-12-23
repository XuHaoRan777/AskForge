import {TVideoComponentConfig} from "./lowCodeVideo";
import {TImageComponentConfig} from "./lowCodeImage";
import {TSwiperComponentConfig} from "./lowCodeSwiper";
import {TCardComponentConfig} from "./lowCodeCard";
import {TListComponentConfig} from "./lowCodeList";
import {TTextComponentConfig} from "./lowCodeText";
import {TSplitComponentConfig} from "./lowCodeSplit";
import {TEmptyComponentConfig} from "./lowCodeEmpty";
import {TRichTextComponentConfig} from "./lowCodeRichText";
import {TQrCodeComponentConfig} from "./lowCodeQrCode";
import {TAlertComponentConfig} from "./lowCodeAlert";
import {TInputComponentConfig} from "./lowCodeInput";
import {TTextAreaComponentConfig} from "./lowCodeTextArea";
import {TRadioComponentConfig} from "./lowCodeRadio";
import {TCheckboxComponentConfig} from "./lowcodeCheckbox";
import {TSelectComponentConfig} from "./lowCodeSelect";

export type TComponentTypes =
    | "video"
    | "swiper"
    | "qrcode"
    | "card"
    | "list"
    | "image"
    | "titleText"
    | "split"
    | "richText"
    | "input"
    | "textArea"
    | "radio"
    | "checkbox"
    | "empty"
    | "alert"
    | "select";

// 组件属性配置
export interface IComponentPropWrapper<T> {
    value: T;
    defaultValue: T;
    isHidden: boolean;
}

// 通用组件属性类型
export interface TBasicComponentConfig<
    T extends TComponentTypes = TComponentTypes,
    P extends Record<string, any> = object,
> {
    type: T;
    id: string;
    props: Partial<P>;
}

// 删除类型里面的可选
export type TransformedComponentConfig<P extends Record<string, any>> = {
    // 如果属性是可选的，就去掉该属性的可选改为必选
    [key in keyof P]-?: IComponentPropWrapper<P[key]>;
}

// 各个组件的配置属性
export type TComponentPropsUnion =
    | TVideoComponentConfig
    | TImageComponentConfig
    | TSwiperComponentConfig
    | TCardComponentConfig
    | TListComponentConfig
    | TTextComponentConfig
    | TSplitComponentConfig
    | TEmptyComponentConfig
    | TRichTextComponentConfig
    | TQrCodeComponentConfig
    | TAlertComponentConfig
    | TInputComponentConfig
    | TTextAreaComponentConfig
    | TRadioComponentConfig
    | TCheckboxComponentConfig
    | TSelectComponentConfig;

// 非输入组件类型数组
export const nonInputComponentTypes: TComponentTypes[] = [
    "video",
    "swiper",
    "qrcode",
    "card",
    "list",
    "image",
    "titleText",
    "split",
    "richText",
    "empty",
    "alert",
];

// 输入文本类型组件
export const textInputComponentTypes: TComponentTypes[] = [
    "input",
    "textArea",
];

// 选择型组件
export const selectComponentTypes: TComponentTypes[] = [
    "radio",
    "checkbox",
    "select",
];

// 输入组件类型数组(包含输入文本和选择型组件)
export const inputComponentTypes: TComponentTypes[] = textInputComponentTypes.concat(selectComponentTypes);
