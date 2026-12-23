import {checkboxComponentDefaultConfig, fillComponentPropsByConfig, ICheckBoxComponentProps} from "@lowcode/share";
import {useMemo} from "react";
import {FormContainer, FormContainerWithList, FormPropLabel} from "../utils/components";
import {Form, Input, Select} from "antd";

export default function CheckboxComponentProps(_props: ICheckBoxComponentProps) {

    const props = useMemo(() => {
        return fillComponentPropsByConfig(_props, checkboxComponentDefaultConfig);
    },[_props]);

    // 添加新选项时默认显示的文本
    function getNewCheckboxItem() {
        return {
            id: "",
            value: `选项${props.options.value.length + 1}`
        }
    }

  return (
    <>
        <FormContainer layout={"vertical"} config={props}>
            <FormPropLabel
                prop={props.title}
                name={"title"}
                label={"标题"}
            >
                <Input />
            </FormPropLabel>

            <FormPropLabel
                prop={props.defaultChecked}
                name={"defaultChecked"}
                label={"默认值"}
            >
                <Select
                    mode="multiple"
                    allowClear
                    options={
                        props.options.value.map((item) => {
                            return {
                                value: item.id,
                                label: item.value
                            }
                        })
                    }
                />
            </FormPropLabel>
        </FormContainer>

        {/*多选项新增表单*/}
        <FormContainerWithList
            keyName="options"
            id={props.id.value}
            items={props.options.value}
            newItemDefaultValue={getNewCheckboxItem()}
            removable
        >
            <Form.Item label="选项名称：" name="value">
                <Input />
            </Form.Item>
        </FormContainerWithList>
    </>
  );
}
