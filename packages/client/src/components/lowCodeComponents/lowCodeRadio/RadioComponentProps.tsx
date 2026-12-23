import {fillComponentPropsByConfig, IRadioComponentProps, radioComponentDefaultConfig} from "@lowcode/share";
import {useMemo} from "react";
import {FormContainer, FormContainerWithList, FormPropLabel} from "../utils/components";
import {Form, Input, Select} from "antd";
import { editorPage } from '../../../store/editorSession';


export default function RadioComponentProps(_props: IRadioComponentProps){

    const props = useMemo(() => {
        return fillComponentPropsByConfig(_props, radioComponentDefaultConfig);
    }, [_props]);

    // 添加新选项时默认显示的文本
    function getNewOptionItem() {
        return {
            id: "",
            value: `选项${props.options.value.length + 1}`
        }
    }

    const lines = editorPage.branching?.lines ?? [{ id: 'main', name: '主线', onFinish: 'return' as const }];
    const jumpOptions = [
        { value: '', label: '继续' },
        { value: 'end', label: '结束问卷' },
        ...lines.map(line => ({ value: line.id, label: line.name })),
    ];

    return (
        <>
            <FormContainer layout={"vertical"} config={props} >
                <FormPropLabel
                    prop={props.title}
                    name={"title"}
                    label={"标题"}
                >
                    <Input />
                </FormPropLabel>

                <FormPropLabel
                    prop={props.defaultRadio}
                    name={"defaultRadio"}
                    label={"默认值"}
                >
                    <Select
                        options={
                            props.options.value.map((item) => (
                                {
                                    value: item.id,
                                    label: item.value,
                                }
                            ))
                        }
                    />
                </FormPropLabel>
            </FormContainer>

            {/*单选项新增表单*/}
            <FormContainerWithList
                keyName="options"
                id={props.id.value}
                items={props.options.value}
                newItemDefaultValue={getNewOptionItem()}
            removable
            >
                <Form.Item label="选项名称：" name="value">
                    <Input />
                </Form.Item>
                <Form.Item label="跳转" name="nextLine" normalize={value => value || undefined}
                    getValueProps={value => ({ value: value ?? '' })}>
                    <Select allowClear placeholder="继续" options={jumpOptions} />
                </Form.Item>
            </FormContainerWithList>
        </>
    )
}
