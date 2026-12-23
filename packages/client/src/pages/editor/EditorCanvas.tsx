import ClassNames from "classnames";
import {observer} from "mobx-react-lite";
import {FC, ReactNode, useMemo, useState} from "react";
import { App, Button, Dropdown, Input, Modal, Select, Tabs, Tooltip } from 'antd';
import { MoreOutlined, PlusOutlined } from '@ant-design/icons';
import { ulid } from 'ulid';
import { runInAction } from 'mobx';
import {TStoreComponents} from "../../store";
import {useComponentKeyPress, useStoreComponents} from "../../hooks";
import { inputComponentTypes, QuestionnaireEndPage, QuestionnaireThemeFrame, QuestionnaireWelcomePage, resolveQuestionnaireLifecyclePages, TComponentPropsUnion } from "@lowcode/share";
import { editorPage } from '../../store/editorSession';
import { useStorePage } from '../../hooks';
import {DragStartEvent} from "@dnd-kit/core";
import SortableContainer from "../../components/dragSortable/SortableContainer";
import SortableItem from "../../components/dragSortable/SortableItem";
import {ComponentToolbar} from "./componentTool/ComponentToolbar";
import {generateComponent} from "./componentRenderer";

interface ComponentWrapperProps {
    id: string;
    children: ReactNode;
    isDraggable: boolean;
    onClick: () => void;
    isCurrentComponent: boolean;
}

// 公共组件的布局样式组件
const ComponentWrapper: FC<ComponentWrapperProps> = ({id, children, isDraggable, isCurrentComponent, onClick,}) => {
    // 设置选中的组件样式和⿏标hover的样式
    const classNames = useMemo(() => {
        return ClassNames({
            "absolute left-0 top-0 w-full h-full z-[999]": true,
            "hover:border-[2.5px] hover:border-blue-500": !isCurrentComponent && !isDraggable,
            "border-[2px] border-blue-400": isCurrentComponent,
        });
    }, [isCurrentComponent, isDraggable]);

    return (
        <div
            className={`relative cursor-pointer component-wrapper component-wrapper[data-id=${id}]`}
            onClick={onClick}
            data-id={id} // 方便工具栏找到当前组件
        >
            <div className={classNames} />
            <div
                className={"pointer-events-none"} // 屏蔽鼠标和减半操作
            >
                {children}
            </div>
        </div>
    );
};

// 低代码视图组件
// 使用 mobx-react-lite 的 observer 函数包裹组件，使组件具有响应式，当 store 中的数据发生变化时，组件会重新渲染
const EditorCanvas: FC<{store: TStoreComponents}> = observer(({store}) =>{
    const { message } = App.useApp();
    const { updatePage } = useStorePage();
    const {
        getComponentById,
        isCurrentComponent,
        setCurrentComponent,
        getCurrentComponentConfig,
        moveComponentInLine,
        getLineComponentIds,
        removeComponentsForLine,
    }  = useStoreComponents();

    const [isDraggable, setIsDraggable] = useState(false);
    const [renamingLineId, setRenamingLineId] = useState<string | null>(null);
    const [renameValue, setRenameValue] = useState('');
    const [deletingLineId, setDeletingLineId] = useState<string | null>(null);

    // 点击组件设置成选中组件，已选中则不做操作
    function handleComponentClick(conf: TComponentPropsUnion) {
        if (!isCurrentComponent(conf)) {
            setCurrentComponent(conf.id);
        }
    }

    // 拖拽开始，设置当前选中的为默认组件
    function handleDragStart(event: DragStartEvent) {
        setCurrentComponent(event.active.id.toString());
        setIsDraggable(true);
    }

    // 拖拽结束，要移动的和被替换的元素下表索引，传入移动组件的函数
    function handleDragEnd(oldIndex: number, newIndex: number) {
        moveComponentInLine({ lineId: editorPage.activeLineId, oldIndex, newIndex });
        setIsDraggable(false);
    }

    const defaultMainLine = { id: 'main', name: '主线', onFinish: 'return' as const };
    const lines = editorPage.branching?.lines ?? [defaultMainLine];
    const mainLineId = lines[0]?.id ?? 'main';
    const selectedLine = lines.find(line => line.id === editorPage.activeLineId) ?? lines[0] ?? defaultMainLine;
    const lineComponentIds = getLineComponentIds(selectedLine.id);

    const incomingJumps = selectedLine.id === mainLineId ? [] : store.sortableCompConfig.flatMap(componentId => {
            const component = store.compConfigs[componentId];
            if (!component || (component.type !== 'radio' && component.type !== 'select')) return [];
            if (component.type === 'select' && component.props.multiple === true) return [];
            const props = component.props as Record<string, unknown>;
            if (!Array.isArray(props.options)) return [];
            return props.options
                .filter((option): option is { nextLine: string } =>
                    !!option && typeof option === 'object' && (option as { nextLine?: unknown }).nextLine === selectedLine.id)
                .map(() => ({
                    componentId,
                    sourceLineId: typeof props.lineId === 'string' ? props.lineId : mainLineId,
                }));
        });
    const incomingSourceLineIds = [...new Set(incomingJumps.map(jump => jump.sourceLineId))];
    const returnSourceName = incomingSourceLineIds.length === 1
        ? lines.find(line => line.id === incomingSourceLineIds[0])?.name ?? '来源线'
        : '来源线';

    function getReturnDestination() {
        if (incomingJumps.length === 0) return '尚无选项跳入本线';
        if (incomingJumps.length > 1) return '回到跳入本线的位置之后继续';

        const { componentId, sourceLineId } = incomingJumps[0];
        const sourceLine = lines.find(line => line.id === sourceLineId);
        const sourceLineName = sourceLine?.name ?? '来源线';
        const sourceComponentIds = getLineComponentIds(sourceLineId);
        const sourceIndex = sourceComponentIds.indexOf(componentId);
        if (sourceIndex < 0) return `回到${sourceLineName}，继续`;

        const questionsBeforeReturn = sourceComponentIds
            .slice(0, sourceIndex + 1)
            .map(getComponentById)
            .filter(component => component && inputComponentTypes.includes(component.type));
        const nextQuestion = sourceComponentIds
            .slice(sourceIndex + 1)
            .map(getComponentById)
            .find(component => component && inputComponentTypes.includes(component.type));
        if (!nextQuestion) return `回到${sourceLineName}，答完`;

        const nextQuestionNumber = questionsBeforeReturn.length + 1;
        const nextQuestionTitle = String((nextQuestion.props as Record<string, unknown>).title ?? '').trim();
        const nextQuestionLabel = nextQuestionTitle
            ? `${nextQuestionNumber}. ${nextQuestionTitle}`
            : `第${nextQuestionNumber}题`;
        return `回到${sourceLineName}，从「${nextQuestionLabel}」之后继续`;
    }

    const returnDestination = selectedLine.id === mainLineId ? '' : getReturnDestination();
    const finishDestination = selectedLine.onFinish === 'end' ? '结束问卷' : returnDestination;
    const finishSelectLabel = selectedLine.onFinish === 'end' ? '结束问卷' : `回到${returnSourceName}`;

    function selectLine(lineId: string) {
        updatePage({ activeLineId: lineId });
        setCurrentComponent(null);
    }

    function addLine() {
        const currentLines = editorPage.branching?.lines ?? [defaultMainLine];
        const names = new Set(currentLines.map(line => line.name));
        let index = currentLines.length;
        while (names.has(`支线${index}`)) index += 1;
        const line = { id: ulid(), name: `支线${index}`, onFinish: 'return' as const };
        updatePage({ branching: { lines: [...currentLines, line] }, activeLineId: line.id });
        setCurrentComponent(null);
    }

    function startRename() {
        if (selectedLine.id === mainLineId) return;
        setRenameValue(selectedLine.name);
        setRenamingLineId(selectedLine.id);
    }

    function finishRename() {
        const name = renameValue.trim();
        if (!name) {
            message.warning('请输入答题线名称');
            return;
        }
        updatePage({ branching: { lines: lines.map(line => line.id === renamingLineId ? { ...line, name } : line) } });
        setRenamingLineId(null);
    }

    function requestDeleteLine() {
        if (selectedLine.id === mainLineId) return;
        const referenced = Object.values(store.compConfigs).some(component => {
            const options = component.props as Record<string, unknown>;
            return Array.isArray(options.options) && options.options.some((option: unknown) =>
                !!option && typeof option === 'object' && (option as { nextLine?: unknown }).nextLine === selectedLine.id);
        });
        if (referenced) {
            message.warning('仍有选项跳转到此线，无法删除');
            return;
        }
        setDeletingLineId(selectedLine.id);
    }

    function confirmDeleteLine() {
        if (!deletingLineId) return;
        runInAction(() => {
            removeComponentsForLine(deletingLineId);
            const remaining = lines.filter(line => line.id !== deletingLineId);
            updatePage({ branching: { lines: remaining }, activeLineId: mainLineId });
            setCurrentComponent(null);
        });
        setDeletingLineId(null);
    }

    function setLineFinish(onFinish: 'return' | 'end') {
        const currentLines = editorPage.branching?.lines ?? [defaultMainLine];
        updatePage({ branching: { lines: currentLines.map(line =>
            line.id === selectedLine.id ? { ...line, onFinish } : line) } });
    }

    // 键盘操作数组的监听时间
    useComponentKeyPress();
    const lifecyclePages = resolveQuestionnaireLifecyclePages(editorPage.theme);
    const editorPageTabs = [
        { key: 'welcome', label: '欢迎页', disabled: !lifecyclePages.welcomePage.enabled },
        { key: 'fill', label: '填写页' },
        { key: 'end', label: '结束页', disabled: !lifecyclePages.endPage.enabled },
    ];
    const deletingLine = lines.find(line => line.id === deletingLineId);
    const deletingComponentCount = deletingLineId ? getLineComponentIds(deletingLineId).length : 0;

    return (
        <>
            <Tabs className="editor-lifecycle-tabs" aria-label="问卷页面" activeKey={editorPage.activeEditorPage}
                items={editorPageTabs.map(tab => ({ ...tab, children: null }))}
                onChange={activeEditorPage => updatePage({ activeEditorPage: activeEditorPage as 'welcome' | 'fill' | 'end' })} />
            <div className="editor-canvas-container">
            {editorPage.activeEditorPage === 'welcome' ? <QuestionnaireWelcomePage theme={editorPage.theme} title={editorPage.title}
                layout={lifecyclePages.welcomePage.layout} buttonText={lifecyclePages.welcomePage.buttonText}
                onStart={() => updatePage({ activeEditorPage: 'fill' })} /> :
             editorPage.activeEditorPage === 'end' ? <QuestionnaireEndPage theme={editorPage.theme}
                layout={lifecyclePages.endPage.layout} thankYouText={lifecyclePages.endPage.thankYouText} /> :
            <QuestionnaireThemeFrame theme={editorPage.theme} title={editorPage.title} description={editorPage.description} page="fill">
            <SortableContainer
                items={lineComponentIds}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
            >
                {
                    // 根据排序过的组件id，获取组件配置，再循环组件配置生成组件
                    lineComponentIds
                        .map((id) => getComponentById(id))
                        .map((conf) => {
                            return (
                                <SortableItem id={conf.id} key={conf.id}>
                                    <ComponentWrapper
                                        id={conf.id}
                                        key={conf.id}
                                        isDraggable={isDraggable}
                                        onClick={() => handleComponentClick(conf)}
                                        isCurrentComponent={
                                            getCurrentComponentConfig.get()?.id === conf.id
                                        }
                                    >
                                        {generateComponent(conf)}
                                    </ComponentWrapper>
                                </SortableItem>
                            );
                        })
                }
            </SortableContainer>
            {selectedLine.id !== mainLineId && <div className="editor-branching-note" role="note"
                aria-label={`${selectedLine.name}结尾去向`}>
                本线答完后 → {finishDestination}
            </div>}
            </QuestionnaireThemeFrame>}
            </div>
            {editorPage.activeEditorPage === 'fill' && <>
                <div className="editor-branching-bar" role="group" aria-label="答题线管理">
                    <Select className="editor-branching-line-select" aria-label="答题线" value={selectedLine.id}
                        options={lines.map(line => ({ value: line.id, label: line.name }))} onChange={selectLine} />
                    <Tooltip title="新建支线">
                        <Button aria-label="新建支线" icon={<PlusOutlined />} onClick={addLine} />
                    </Tooltip>
                    {selectedLine.id !== mainLineId && <Dropdown trigger={['click']} menu={{ items: [
                        { key: 'rename', label: '重命名支线', onClick: startRename },
                        { key: 'delete', label: '删除支线', danger: true, onClick: requestDeleteLine },
                    ] }}>
                        <Button aria-label="支线操作" icon={<MoreOutlined />} />
                    </Dropdown>}
                    {selectedLine.id !== mainLineId && <div className="editor-branching-finish">
                        <Select<'return' | 'end'> aria-label={`${selectedLine.name}答完后的去向`}
                            prefix="答完后"
                            value={selectedLine.onFinish} options={[
                                { value: 'return', label: returnDestination },
                                { value: 'end', label: '结束问卷' },
                            ]} onChange={setLineFinish} popupMatchSelectWidth={false}
                            className="editor-branching-finish-select"
                            classNames={{ popup: { root: 'editor-branching-finish-popup' } }}
                            labelRender={({ label }) => <span className="editor-branching-finish-selection"
                                title={typeof label === 'string' ? label : undefined}>{finishSelectLabel}</span>} />
                    </div>}
                </div>
            </>}
            <ComponentToolbar store={store} />
            <Modal open={renamingLineId !== null} title="重命名支线" okText="保存" cancelText="取消"
                okButtonProps={{ 'aria-label': '保存支线名称' }} cancelButtonProps={{ 'aria-label': '取消重命名' }}
                onOk={finishRename} onCancel={() => setRenamingLineId(null)}>
                <Input aria-label="支线名称" value={renameValue}
                    onChange={event => setRenameValue(event.target.value)} onPressEnter={finishRename} />
            </Modal>
            <Modal open={deletingLineId !== null} title="删除支线" okText="删除" cancelText="取消"
                okButtonProps={{ danger: true, 'aria-label': '确认删除支线' }} cancelButtonProps={{ 'aria-label': '取消删除支线' }}
                onOk={confirmDeleteLine} onCancel={() => setDeletingLineId(null)}>
                <p>将删除“{deletingLine?.name}”及其中 {deletingComponentCount} 个组件，确定删除吗？</p>
            </Modal>
        </>
    );
});

export default EditorCanvas;
