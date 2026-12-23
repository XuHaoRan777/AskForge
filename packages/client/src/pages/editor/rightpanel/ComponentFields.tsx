import {FC} from "react";
import {TStoreComponents} from "../../../store";
import {observer} from "mobx-react-lite";
import {useStoreComponents} from "../../../hooks";
import {toJS} from "mobx";
import {getComponentPropsByType} from "../../../components/lowCodeComponents";


const ComponentFields: FC<{ store: TStoreComponents }> = observer(({store}) => {
    const { getCurrentComponentConfig } = useStoreComponents();

    // 未选中组件展示
    if(!store.currentCompConfig){
        return <div className={"text-center"}>未选中组件</div>
    }

    // 右侧的配置属性组件
    // @ts-expect-error ignore type
    const ComponentProps = getComponentPropsByType(getCurrentComponentConfig.get()?.type);

    return (
        <ComponentProps
            {...toJS(getCurrentComponentConfig.get()?.props)}
            id={getCurrentComponentConfig.get()?.id}
        />
    );
});

export default ComponentFields;
