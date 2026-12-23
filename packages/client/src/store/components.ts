import {makeAutoObservable} from "mobx";
import {TComponentPropsUnion} from "@lowcode/share";

interface IStoreComponents {
    compConfigs: Record<string, TComponentPropsUnion>; // 所有组件属性信息
    sortableCompConfig: string[]; // 所有组件的排序
    currentCompConfig: string | null; // 当前选中的组件，用来显示选择效果、右侧加载属性
    copiedCompConfig: TComponentPropsUnion | null; // 复制组件
    itemsExpandIndex: number; // 组件属性选项展开折叠, 0: 折叠。1: 展开
}

export function createStoreComponents() {
    return makeAutoObservable<IStoreComponents>({
        compConfigs: {},
        sortableCompConfig: [],
        currentCompConfig: null,
        copiedCompConfig: null,
        itemsExpandIndex: 0,
    });
}

export type TStoreComponents = ReturnType<typeof createStoreComponents>