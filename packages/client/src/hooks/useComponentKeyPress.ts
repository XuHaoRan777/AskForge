import {useStoreComponents} from "./useStoreComponents";
// import {message} from "antd";
import {useKeyPress} from "ahooks";

// 使用组件按键事件
export function useComponentKeyPress() {

    const {
        undo, // 撤销
        redo, // 重做
        moveUpComponent, // 上移组件
        moveDownComponent, // 下移组件
        pasteCopiedComponent, // 粘贴已复制的组件
        copyCurrentComponent, // 复制当前组件
        removeCurrentComponent, // 移除当前组件
        getCurrentComponentConfig, // 获取当前组件配置
    } = useStoreComponents();

    /**
     * 验证组件
     * @returns {boolean} 组件是否存在且焦点点在按钮元素上
     */
    function validateComponent() {
        // 当前是否有选中的组件
        const isCompExist = getCurrentComponentConfig.get() !== null;
        // 是否为问卷组件
        const currentComponent = document.querySelector(`.component-wrapper[data-id="${getCurrentComponentConfig.get()?.id}"]`);
        // 当前组件是否包含焦点，且焦点在问卷组件元素上
        const isActive = currentComponent && (currentComponent.contains(document.activeElement) || document.activeElement?.matches('div[role="button"]'));

        if (!isCompExist) {
            // message.warning('请选择组件');
            return false;
        }
        return isActive;
    }

    // 上移组件
    useKeyPress("uparrow", () => {
        if(!validateComponent()){
            return;
        }
        moveUpComponent();
    });

    // 下移组件
    useKeyPress("downarrow", () => {
        if(!validateComponent()){
            return;
        }
        moveDownComponent();
    });

    // 移除当前组件
    useKeyPress(["delete", "backspace"], () => {
        if(!validateComponent()){
            return;
        }
        removeCurrentComponent();
    });

    // 复制当前组件
    useKeyPress(["ctrl.c", "meta.c"], () => {
        if(!validateComponent()){
            return;
        }
        copyCurrentComponent();
    });

    // 粘贴已复制的组件
    useKeyPress(["ctrl.v", "meta.v"], () => {
        if (!validateComponent()) {
            return;
        }
        pasteCopiedComponent();
    });

    // 重做
    useKeyPress(["ctrl.shift.z", "meta.shift.z"], () => {
        if(!validateComponent()){
            return;
        }
        redo();
    });

    // 撤销
    useKeyPress(["ctrl.z", "meta.z"],
        () => {
            if (!validateComponent()) {
                return;
            }
            undo();
        },
        {
            // 不严格匹配的话会和redo一次再undo
            exactMatch: true
        }
    );
}
