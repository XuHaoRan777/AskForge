import {toJS} from "mobx";
import {getComponentByType, TBasicComponentConfig} from "@lowcode/share";
import { editorPage } from '../../store/editorSession';

export function generateComponent(conf: TBasicComponentConfig) {
    const Component = getComponentByType(conf.type);
    const props = { ...toJS(conf.props) } as Record<string, unknown>;
    const supportsJump = conf.type === 'radio' || (conf.type === 'select' && props.multiple !== true);
    if (supportsJump && Array.isArray(props.options)) {
        const lines = editorPage.branching?.lines ?? [{ id: 'main', name: '主线', onFinish: 'return' as const }];
        props.options = props.options.map(option => {
            if (!option?.nextLine) return option;
            const target = option.nextLine === 'end' ? '结束' : lines.find(line => line.id === option.nextLine)?.name;
            return target ? { ...option, value: `${option.value} → ${target}` } : option;
        });
    }
    return <Component {...props} key={conf.id} />;
}
