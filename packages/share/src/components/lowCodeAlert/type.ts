import {TBasicComponentConfig, TransformedComponentConfig} from "../type";

// 提示框组件的属性
export interface IAlertComponentProps {
    id: string;
    message: string; // 提示信息
    description?: string; // 描述信息
    type: 'success' | 'info' | 'warning' | 'error'; // 提示类型
    showIcon?: boolean; // 是否显示图标
    closable?: boolean; // 是否显示关闭按钮
}

// 转换成通用组件类型
export type TAlertComponentConfig = TBasicComponentConfig<'alert', IAlertComponentProps>;

// 剔除可选属性
export type TAlertComponentConfigResult = TransformedComponentConfig<IAlertComponentProps>;

// 提示框属性的默认值
export const alertComponentDefaultConfig: TAlertComponentConfigResult = {
    id: {
        value: '',
        defaultValue: '',
        isHidden: true,
    },
    message: {
        value: '提示信息',
        defaultValue: '提示信息',
        isHidden: false,
    },
    description: {
        value: '',
        defaultValue: '',
        isHidden: false,
    },
    type: {
        value: 'warning',
        defaultValue: 'warning',
        isHidden: false,
    },
    showIcon: {
        value: true,
        defaultValue: true,
        isHidden: false,
    },
    closable: {
        value: false,
        defaultValue: false,
        isHidden: false,
    },
}