import {FC, useEffect, useEffectEvent, useState, useCallback, ReactNode} from "react";
import { useStoreComponents } from "../../../hooks";
import {TStoreComponents} from "../../../store";
import {CopyOutlined, DeleteOutlined, DownOutlined, SnippetsOutlined, UpOutlined} from "@ant-design/icons";

interface ComponentToolbarProps {
    store: TStoreComponents;
}

export const ComponentToolbar: FC<ComponentToolbarProps> = ({store}) => {
    const {
        storeComponents,
        getCurrentComponentConfig,
        moveUpComponent,
        moveDownComponent,
        removeCurrentComponent,
        copyCurrentComponent,
        pasteCopiedComponent
    } = useStoreComponents();
    const currentComponentConfig = getCurrentComponentConfig.get();
    const findCurrentComponent = useEffectEvent(() => {
        const componentWrappers = document.querySelectorAll(".component-wrapper");
        let currentComponent = null;
        componentWrappers?.forEach((element) => {
            if (element.getAttribute("data-id") === store.currentCompConfig) {
                currentComponent = element;
            }
        });
        return currentComponent as HTMLDivElement | null;
    });

    // 当选了组件时，展示工具栏
    const [showToolbar, setShowToolbar] = useState(false);
    // 当监听到当前选中组件元素在画布中滚动至消失一部分时，隐藏工具栏
    const [scrollHidden, setScrollHidden] = useState(false);
    const [transformStyle, setTransformStyle] = useState<string>("translate(0px, 0px)");

    // 获取当前默认选中的组件 DOM 元素
    // 来观察当前组件是否可⻅，去展示或者隐藏⼯具栏
    useEffect(() => {
        // 获取canvas容器元素
        const oCanvasContainer = document.querySelector(".editor-canvas-container");
        // 获取当前组件的配置信息
        const currentComponent = findCurrentComponent();
        // 创建⼀个Intersection Observer实例
        // ⽤于观察某个组件元素是否进⼊或离开视⼝
        const _observer = new IntersectionObserver(
            (entries) => {
                // 遍历entries数组
                entries.forEach((entry) => {
                    // 如果当前元素不是当前组件，则直接返回
                    if (entry.target !== currentComponent){
                        return;
                    }
                    // 如果元素是可⻅的，则展示⼯具栏
                    setScrollHidden(!entry.isIntersecting);
                });
            },
            // Intersection Observer的配置选项
            {
                // 定义观察的可⻅性阈值，当元素完全进⼊或离开视⼝时触发回调
                threshold: 0.8, // 当元素80%进⼊视⼝时触发回调
                // 将根元素设置为canvas容器元素
                root: oCanvasContainer,
            }
        );
        // 如果当前组件和canvas容器元素都存在，则将当前组件添加到观察列表中
        if (currentComponent && oCanvasContainer) {
            _observer.observe(currentComponent);
        }

        // 在组件卸载时，清除Intersection Observer的监听
        return () => {
            _observer.disconnect();
        };
        // getCurrentComponentConfig.get()默认选中变化重新执⾏, 滚动触发hidden变化重新执⾏
    }, [currentComponentConfig]);

    // 更新工具栏位置
    const updateToolbarPosition = useCallback(() => {
        if (!storeComponents.currentCompConfig) {
            setShowToolbar(false);
            return;
        }

        const componentWrappers = document.querySelectorAll(".component-wrapper");
        const canvas = document.querySelector(".editor-canvas-container");
        const canvasRect = canvas?.getBoundingClientRect();
        const toolbarWidth = document.querySelector(".editor-selection-toolbar")?.getBoundingClientRect().width ?? 0;
        componentWrappers.forEach((item) => {
            if (item.getAttribute("data-id") === storeComponents.currentCompConfig) {
                const rect = item.getBoundingClientRect();
                const canvasRight = canvasRect ? canvasRect.right + window.scrollX : rect.right + window.scrollX;
                // 工具条贴在选中框右上角外侧，右缘与框对齐，不遮题目内容（R24）；
                // 框顶离画布顶太近、上方放不下时，改放到框底下方。
                const toolbarHeight = document.querySelector(".editor-selection-toolbar")?.getBoundingClientRect().height ?? 28;
                const x = Math.max(rect.left + window.scrollX, Math.min(rect.right + window.scrollX - toolbarWidth, canvasRight - toolbarWidth));
                const canvasTop = canvasRect ? canvasRect.top : 0;
                const y = rect.top - toolbarHeight - 4 >= canvasTop
                    ? rect.top + window.scrollY - toolbarHeight - 4
                    : rect.bottom + window.scrollY + 4;
                setTransformStyle(`translate(${x}px, ${y}px)`); // 使用 translate 平移
                setShowToolbar(true);
            }
        });
    }, [storeComponents.currentCompConfig]);

    // 监听窗口大小变化和滚动事件，更新工具栏位置
    useEffect(() => {
        updateToolbarPosition(); // 初始化位置
        const handleResize = () => requestAnimationFrame(updateToolbarPosition);
        const handleScroll = () => requestAnimationFrame(updateToolbarPosition);
        const canvas = document.querySelector(".editor-canvas-container");
        const frame = canvas?.querySelector(".questionnaire-theme section");
        const layoutObserver = new ResizeObserver(handleResize);
        const contentObserver = new MutationObserver(handleResize);
        if (frame) {
            layoutObserver.observe(frame);
            contentObserver.observe(frame, {childList: true, subtree: true, characterData: true});
        }

        window.addEventListener("resize", handleResize);
        window.addEventListener("scroll", handleScroll, true); // 监听画布容器的滚动

        return () => {
            window.removeEventListener("resize", handleResize);
            window.removeEventListener("scroll", handleScroll, true);
            layoutObserver.disconnect();
            contentObserver.disconnect();
        };
    }, [updateToolbarPosition, storeComponents.sortableCompConfig]);

    // ⼯具栏的按钮点击
    function handleOnClick(fn: () => void) {
        fn();
    }

    return (
        <div
            className={`editor-selection-toolbar absolute p-[4px] text-sm text-white flex items-center gap-2
                        ${(showToolbar && !scrollHidden) ? "block" : "invisible"}`}
            style={{
                left: 0, // 使用 left: 0 保证工具栏的占位
                top: 0, // 使用 top: 0 保证工具栏的占位
                transform: transformStyle, // 使用 translate 来平移
                transition: "none", // 去掉过渡动画
            }}
        >
            <EditorChooseToolbarIconContainer onClick={() => handleOnClick(removeCurrentComponent)}>
                <DeleteOutlined />
            </EditorChooseToolbarIconContainer>
            <EditorChooseToolbarIconContainer onClick={() => handleOnClick(copyCurrentComponent)}>
                <CopyOutlined />
            </EditorChooseToolbarIconContainer>
            <EditorChooseToolbarIconContainer onClick={() => handleOnClick(pasteCopiedComponent)}>
                <SnippetsOutlined />
            </EditorChooseToolbarIconContainer>
            <EditorChooseToolbarIconContainer onClick={() => handleOnClick(moveUpComponent)}>
                <UpOutlined />
            </EditorChooseToolbarIconContainer>
            <EditorChooseToolbarIconContainer onClick={() => handleOnClick(moveDownComponent)}>
                <DownOutlined />
            </EditorChooseToolbarIconContainer>
        </div>
    );
};

const EditorChooseToolbarIconContainer: FC<{children: ReactNode, onClick: () => void}> = ({children, onClick}) => {

    return (
        <div
            className={"cursor-pointer hover:bg-gray-50/50 px-0.5 transition-colors"}
            onClick={onClick}
        >
            {children}
        </div>
    );
};
