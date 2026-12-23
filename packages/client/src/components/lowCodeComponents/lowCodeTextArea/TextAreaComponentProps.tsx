import {fillComponentPropsByConfig, ITextAreaComponentProps, textAreaComponentDefaultConfig} from "@lowcode/share";
import {FormContainer, FormPropLabel} from "../utils/components";
import {useMemo} from "react";
import {Input} from "antd";

export default function TextAreaComponentProps(_props: ITextAreaComponentProps) {

    const props = useMemo(() => {
        return fillComponentPropsByConfig(_props, textAreaComponentDefaultConfig);
    },[_props]);

    return (
        <FormContainer layout={"vertical"} config={props} >
            <FormPropLabel
                prop={props.title}
                name={"title"}
                label={"标题"}
            >
                <Input />
            </FormPropLabel>

            <FormPropLabel
                prop={props.text}
                name={"text"}
                label={"默认内容"}
            >
                <Input />
            </FormPropLabel>

            <FormPropLabel
                prop={props.placeholder}
                name={"placeholder"}
                label={"占位符"}
            >
                <Input />
            </FormPropLabel>
        </FormContainer>
    )
}