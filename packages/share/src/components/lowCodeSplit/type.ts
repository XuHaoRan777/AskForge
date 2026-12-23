import {TBasicComponentConfig, TransformedComponentConfig} from "../type";

// 分割线组件的属性
export interface ISplitComponentProps {
    id: string;
    text: string;
    variant: "solid" | "dashed" | "dotted"; // 分割线类型，实线、虚线、点线
    orientation: "left" | "center" | "right"; // 文本位置
    orientationMargin: number; // 分割文本为左或右时的间距
    plain: boolean; // 是否为普通分割线
}

// 转成通用组件类型
export type TSplitComponentConfig = TBasicComponentConfig<"split", ISplitComponentProps>;

// 剔除可选属性
export type TSplitComponentConfigResult = TransformedComponentConfig<ISplitComponentProps>

// 分割线属性的默认值
export const splitComponentDefaultConfig: TSplitComponentConfigResult = {
    id: {
        value: "",
        defaultValue: "",
        isHidden: true,
    },
    text: {
        value: "分割线文本",
        defaultValue: "分割线文本",
        isHidden: false,
    },
    variant: {
        value: "solid",
        defaultValue: "solid",
        isHidden: false,
    },
    orientation: {
        value: "center",
        defaultValue: "center",
        isHidden: false,
    },
    orientationMargin: {
        value: 0,
        defaultValue: 0,
        isHidden: false,
    },
    plain: {
        value: false,
        defaultValue: false,
        isHidden: false,
    }
};
