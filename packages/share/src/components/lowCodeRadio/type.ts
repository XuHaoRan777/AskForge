import {TBasicComponentConfig, TransformedComponentConfig} from "../type";
import {generateUUID} from "../../utils/IdUtil";

// 单选项组件的属性
export interface IRadioComponentProps {
    id: string;
    title: string;
    defaultRadio: string | null;
    options: {
        id: string;
        value: string;
    }[];
    onUpdate: (value: string[]) => void;
}


// 转换成通用组件类型
export type TRadioComponentConfig = TBasicComponentConfig<"radio", IRadioComponentProps>;

// 剔除可选属性
export type TRadioComponentConfigResult = TransformedComponentConfig<IRadioComponentProps>;

// 默认选项
export const defaultOption = {
    id: generateUUID(26),
    value: "选项1",
};

// 单选项组件的默认值
export const radioComponentDefaultConfig: TRadioComponentConfigResult = {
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
    defaultRadio: {
        value: null,
        defaultValue: null,
        isHidden: false
    },
    options: {
        value: [defaultOption],
        defaultValue: [defaultOption],
        isHidden: false
    },
    onUpdate: {
        value: value => {},
        defaultValue: value => {},
        isHidden: false
    }
};