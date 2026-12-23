import {fillComponentPropsByConfig, IListComponentProps, listComponentDefaultConfig, listItem} from "@lowcode/share";
import {useMemo} from "react";
import {FormContainerWithList} from "../utils/components";
import {Form, Input} from "antd";
import {FileModalInput} from "../utils";


export default function ListComponentProps(_props: IListComponentProps) {

    const props = useMemo(() => {
        return fillComponentPropsByConfig(_props ,listComponentDefaultConfig)
    }, [_props]);

    if(props.items.isHidden){
        return <>暂无可选配置</>;
    }

    return (
        <>
            {/*列表属性配置表单*/}
            <FormContainerWithList
                keyName={"items"}
                id={props.id.value}
                items={props.items.value}
                newItemDefaultValue={listItem}
            >
                <Form.Item label={"标题: "} name={"title"}>
                    <Input />
                </Form.Item>

                <Form.Item label={"标题点击跳转链接: "} name={"titleLink"}>
                    <Input />
                </Form.Item>

                <Form.Item label={"头像: "} name={"avatar"}>
                    <FileModalInput type={"image"} />
                </Form.Item>

                <Form.Item label={"描述: "} name={"description"}>
                    <Input />
                </Form.Item>
            </FormContainerWithList>
        </>
    );
}