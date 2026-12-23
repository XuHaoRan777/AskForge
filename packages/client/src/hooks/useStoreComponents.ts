import {TStoreComponents} from "../store/components";
import {action, computed, toJS} from "mobx";
import {ulid} from "ulid";
import {calcValueByString, TComponentPropsUnion, TComponentTypes, type QuestionnaireResultConfig} from "@lowcode/share";
import {App} from "antd";
import {arrayMove} from "@dnd-kit/sortable";
import {editorComponents as storeComponents, editorPage, editorUndo as storeComponentsUndo} from "../store/editorSession";
import {createComponentProps} from "../utils/componentDefaults";




export function useStoreComponents() {
    const {message} = App.useApp();
    const mainLineId = () => editorPage.branching?.lines[0]?.id ?? 'main';
    const componentLineId = (id: string) => {
        const props = storeComponents.compConfigs[id]?.props as Record<string, unknown> | undefined;
        return typeof props?.lineId === 'string' ? props.lineId : mainLineId();
    };
    const removeResultReferences = ({ componentIds = [], optionIds = new Map<string, Set<string>>(), lineIds = [] }: {
        componentIds?: string[];
        optionIds?: Map<string, Set<string>>;
        lineIds?: string[];
    }) => {
        const config = editorPage.resultConfig;
        if (!config) return;
        const removedComponents = new Set(componentIds);
        const removedLines = new Set(lineIds);
        const keepCondition = (condition: QuestionnaireResultConfig['rules'][number]['conditions'][number]) => {
            if (condition.kind === 'option') {
                return !removedComponents.has(condition.componentId) && !optionIds.get(condition.componentId)?.has(condition.optionId);
            }
            return !removedLines.has(condition.lineId);
        };
        editorPage.resultConfig = {
            ...config,
            optionScores: config.optionScores.filter(score =>
                !removedComponents.has(score.componentId) && !optionIds.get(score.componentId)?.has(score.optionId)),
            rules: config.rules.map(rule => ({ ...rule, conditions: rule.conditions.filter(keepCondition) })),
        };
    };
    // 默认选中的组件
    const setCurrentComponent = action((id: string | null) => {
        storeComponents.currentCompConfig = id;
    });

    // 点击组件标签时触发，根据组件类型将新的组件配置添加到 store 中
    const push = action((type: TComponentTypes) => {
        // 创建一个新的组件配置
        const id = ulid();
        const props = createComponentProps(type, id) as Record<string, unknown>;
        if (editorPage.activeLineId !== mainLineId()) props.lineId = editorPage.activeLineId;
        const comp = { id, type, props } as TComponentPropsUnion;
        // 将新的组件配置添加到 store 中
        storeComponents.compConfigs[comp.id] = comp;
        // 将新的组件配置的 id 添加到排序数组中
        storeComponents.sortableCompConfig.push(comp.id);
        // 设置组件为当前选中
        setCurrentComponent(comp.id);
    });

    // 定义根据id获取组件配置的函数
    const getComponentById = action((id: string) => {
        return storeComponents.compConfigs[id];
    });

    // 判断是否为当前组件
    const isCurrentComponent = action((compConfig: TComponentPropsUnion) => {
        return getCurrentComponentConfig.get()?.id === compConfig.id;
    });

    // 返回默认选中组件属性信息
    const getCurrentComponentConfig = computed(() => {
        return storeComponents.currentCompConfig
            ? storeComponents.compConfigs[storeComponents.currentCompConfig]
            : null;
    });

    // 定义根据props更新当前组件的函数
    const updateCurrentComponent = action((compConfig: TComponentPropsUnion["props"]) => {
        // 遍历传入的comConfig对象，更新当前组件配置的props属性
        const curCompConfig = getCurrentComponentConfig.get();
        if(!curCompConfig){
            return
        }

        const currentProps = curCompConfig.props as Record<string, unknown>;
        const previousOptions = Array.isArray(currentProps.options) ? currentProps.options as { id?: unknown }[] : undefined;

        for( const [key, value] of Object.entries(compConfig)){
            // 更新当前组件配置的props属性
            // @ts-expect-error ignore type
            curCompConfig.props[key] = calcValueByString(value);
        }

        const updatedOptions = (curCompConfig.props as Record<string, unknown>).options;
        if (previousOptions && Array.isArray(updatedOptions)) {
            const nextOptionIds = new Set(updatedOptions.map((option: { id?: unknown }) => option?.id)
                .filter((id): id is string => typeof id === 'string'));
            const removedOptionIds = new Set(previousOptions.map(option => option?.id)
                .filter((id): id is string => typeof id === 'string' && !nextOptionIds.has(id)));
            if (removedOptionIds.size) {
                const props = curCompConfig.props as Record<string, unknown>;
                if (typeof props.defaultRadio === 'string' && removedOptionIds.has(props.defaultRadio)) props.defaultRadio = '';
                if (Array.isArray(props.defaultSelected)) {
                    props.defaultSelected = props.defaultSelected.filter((id: unknown) => !removedOptionIds.has(String(id)));
                }
                removeResultReferences({ optionIds: new Map([[curCompConfig.id, removedOptionIds]]) });
            }
        }
        if ((curCompConfig.type === 'radio' ||
            (curCompConfig.type === 'select' && curCompConfig.props.multiple !== true)) &&
            !editorPage.branching && Array.isArray(updatedOptions) &&
            updatedOptions.some(option => typeof option?.nextLine === 'string' && option.nextLine.length > 0)) {
            editorPage.branching = { lines: [{ id: 'main', name: '主线', onFinish: 'return' }] };
        }

    });


    type TUpdateCurrentCompConfigWithArray = (args: {
        key: string;
        index: number;
        field: string;
        value: string;
    }) => void;
    // 定义带有数组参数的更新当前组件配置的函数
    const updateCurrentCompConfigWithArray: TUpdateCurrentCompConfigWithArray =
        action(({ key, index, field, value }) => {
            // 获取当前组件配置
            const curCompConfig = getCurrentComponentConfig.get();
            if(!curCompConfig){
                return;
            }

            // 更新当前组件配置的props属性
            // @ts-expect-error ignore type
            curCompConfig.props[key][index][field] = value;
        });

    // 定义展开或折叠组件列表的函数
    const setItemsExpandIndex = action((index: number) => {
        storeComponents.itemsExpandIndex = index;
    });

    // 定义撤销操作的函数
    const undo = action(() => {
        // 判断有无上一步
        if(!storeComponentsUndo.hasUndo){
            message.warning("没有可撤销的操作");
            return;
        }
        // 执行撤销操作
        storeComponentsUndo.undo();
    });

    // 定义重做操作的函数
    const redo = action(() => {
        // 判断有无下一步
        if(!storeComponentsUndo.hasRedo){
            message.warning("没有可重做的操作");
            return;
        }
        // 执行重做操作
        storeComponentsUndo.redo();
    });

    // 定义移动组件的函数
    const moveComponent: (props: {oldIndex:number, newIndex: number}) => void =
        action(({oldIndex, newIndex}) => {
            // arrayMove根据两个索引子排序数组，返回排序后的数组
            storeComponents.sortableCompConfig = arrayMove(storeComponents.sortableCompConfig, oldIndex, newIndex);
    });

    const getLineComponentIds = (lineId: string) => storeComponents.sortableCompConfig
        .filter(id => componentLineId(id) === lineId);

    const moveComponentInLine = action(({lineId, oldIndex, newIndex}: {lineId: string; oldIndex: number; newIndex: number}) => {
        const ids = getLineComponentIds(lineId);
        if (oldIndex < 0 || newIndex < 0 || oldIndex >= ids.length || newIndex >= ids.length) return;
        const moved = arrayMove(ids, oldIndex, newIndex);
        let lineIndex = 0;
        storeComponents.sortableCompConfig = storeComponents.sortableCompConfig.map(id =>
            componentLineId(id) === lineId ? moved[lineIndex++] : id);
    });

    // 定义向上移动组件的函数
    const moveUpComponent = action(() => {
        // 获取当前组件所在数组中的旧索引
        const lineId = editorPage.activeLineId;
        const oldIndex = getLineComponentIds(lineId).indexOf(storeComponents.currentCompConfig ?? '');
        if (oldIndex > 0) {
            moveComponentInLine({ lineId, oldIndex, newIndex: oldIndex - 1 });
        } else {
            message.warning("此组件已经是第一个了");
        }
    });

    // 定义向下移动组件的函数
    const moveDownComponent = action(() => {
        // 获取当前组件所在数组中的旧索引
        const lineId = editorPage.activeLineId;
        const lineIds = getLineComponentIds(lineId);
        const oldIndex = lineIds.indexOf(storeComponents.currentCompConfig ?? '');
        if (oldIndex >= 0 && oldIndex < lineIds.length - 1) {
            moveComponentInLine({ lineId, oldIndex, newIndex: oldIndex + 1 });
        } else {
            message.warning("此组件已经是最后一个了");
        }
    });

    // 定义删除当前组件的函数
    const removeCurrentComponent = action(() => {
        // 获取档期啊拟组建配置的id在storeComponents.sortableCompConfig数组中的索引
        const curCompConfig = getCurrentComponentConfig.get();
        if (!curCompConfig) {
            return;
        }

        const lineId = componentLineId(curCompConfig.id);
        const lineIds = getLineComponentIds(lineId);
        const index = lineIds.indexOf(curCompConfig.id);
        removeResultReferences({ componentIds: [curCompConfig.id] });
        // 从storeComponents.sortableCompConfig数组中删除当前前组件
        storeComponents.sortableCompConfig = storeComponents.sortableCompConfig.filter(id => id !== curCompConfig.id);
        // 从storeComponents.compConfigs对象中删除当前组件配置
        delete storeComponents.compConfigs[curCompConfig.id];

        // 如果当前组件被删除，则当前组件配置设置为上一个组件的配置，如果不存在则设置为第一个组件的配置
        const remainingLineIds = getLineComponentIds(lineId);
        const rollbackIndex = Math.max(0, index - 1);
        storeComponents.currentCompConfig = remainingLineIds[rollbackIndex] || null;
    });

    const removeComponentsForLine = action((lineId: string) => {
        const removed = getLineComponentIds(lineId);
        removeResultReferences({ componentIds: removed, lineIds: [lineId] });
        if (!removed.length) return 0;
        removed.forEach(id => { delete storeComponents.compConfigs[id]; });
        storeComponents.sortableCompConfig = storeComponents.sortableCompConfig.filter(id => !removed.includes(id));
        if (storeComponents.currentCompConfig && removed.includes(storeComponents.currentCompConfig)) {
            storeComponents.currentCompConfig = null;
        }
        return removed.length;
    });

    // 定义替换组件配置的函数
    const _replace = action((value: TStoreComponents) => {
        storeComponents.compConfigs = value.compConfigs;
        storeComponents.currentCompConfig = value.currentCompConfig;
        storeComponents.sortableCompConfig = value.sortableCompConfig;
    });

    // 获取组件再数据中所有的 computed property
    const getCurrentComponentIndex = computed(() => {
        // 返回storeComponents.sortableCompConfig数组中当前组件配置的id所在位置
        return storeComponents.sortableCompConfig.indexOf(getCurrentComponentConfig.get()!.id);
    });

    // 定义复制当前组件的函数
    const copyCurrentComponent = action(() => {
        // 获取当前组件配置
        const curCompConfig = getCurrentComponentConfig.get();
        if (!curCompConfig) {
            return;
        }

        // 复制当前组件配置，转换为JS对象，并保存到storeComponents.copiedCompConfig中
        storeComponents.copiedCompConfig = toJS(curCompConfig);
    });

    // 定义粘贴已复制的组件的函数
    const pasteCopiedComponent = action(() => {
        // 获取已复制的组件配置
        if (!storeComponents.copiedCompConfig) {
            return;
        }

        // 创建一个新的组件配置
        const comp: TComponentPropsUnion = {
            ...JSON.parse(JSON.stringify(storeComponents.copiedCompConfig)),
            id: ulid()
        };
        const props = comp.props as Record<string, unknown>;
        if (editorPage.activeLineId === mainLineId()) delete props.lineId;
        else props.lineId = editorPage.activeLineId;
        // 将新的组件配置添加到storeComponents.compConfigs中
        storeComponents.compConfigs[comp.id] = comp;
        // 将新的组件配置的id添加到storeComponents.sortableCompConfig数组中
        storeComponents.sortableCompConfig.push(comp.id);
        // 设置新的组件配置为当前选中
        setCurrentComponent(comp.id);
    });



    return { storeComponents, setCurrentComponent, push, getComponentById, isCurrentComponent, getCurrentComponentConfig, updateCurrentComponent, updateCurrentCompConfigWithArray, setItemsExpandIndex, undo, redo, moveComponent, moveComponentInLine, getLineComponentIds, removeComponentsForLine, moveUpComponent, moveDownComponent, removeCurrentComponent, _replace, copyCurrentComponent, pasteCopiedComponent, getCurrentComponentIndex };
}
