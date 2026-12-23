import {TBasicComponentConfig, TransformedComponentConfig} from "../type";
import {generateUUID} from "../../utils/IdUtil";


// 列表项属性
export interface IListItem {
    id: string;
    title: string;
    avatar: string;
    description: string;
    titleLink: string;
}
// 列表组件属性
export interface IListComponentProps {
    id: string;
    items: IListItem[];
}

// 转换成通用组件类型
export type TListComponentConfig = TBasicComponentConfig<"list", IListComponentProps>;

// 剔除可选属性
export type TListComponentConfigResult = TransformedComponentConfig<IListComponentProps>

// 列表子项默认值
export const listItem: IListItem = {
    id: generateUUID(26),
    title: "标题",
    avatar: "https://api.dicebear.com/7.x/miniavs/svg?seed=0",
    description: "描述",
    titleLink: "https://www.google.com"
}

// 列表组件默认值
export const listComponentDefaultConfig: TListComponentConfigResult = {
    id: {
        value: "",
        defaultValue: "",
        isHidden: true
    },
    items: {
        value: [listItem],
        defaultValue: [listItem],
        isHidden: false
    }
}