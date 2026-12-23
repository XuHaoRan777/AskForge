import {fillComponentPropsByConfig, ITextComponentProps, textComponentDefaultConfig} from "@lowcode/share";
import {useMemo} from "react";
import {FormContainer, FormPropLabel} from "../utils/components";
import {Input, Segmented} from "antd";
import type {SegmentedLabeledOption} from "antd/es/segmented";


export default function TextComponentProps(_props: ITextComponentProps){

    const props = useMemo(() => {
        return fillComponentPropsByConfig(_props, textComponentDefaultConfig);
    },[_props]);

    const fontSizeOptions :SegmentedLabeledOption[] = [
        {
            value: "sm",
            label: "小"
        },
        {
            value: "lg",
            label: "大"
        },
        {
            value: "base",
            label: "默认"
        },
        {
            value: "xl",
            label: "超大"
        },
        {
            value: "xs",
            label: "超小"
        }
    ];

    return (
        <>
            <FormContainer layout={"vertical"} config={props}>
                <FormPropLabel
                    prop={props.title}
                    name={"title"}
                    label={"标题内容:"}
                >
                    <Input />
                </FormPropLabel>

                <FormPropLabel
                    prop={props.size}
                    name={"size"}
                    label={"字体大小:"}
                >
                    <Segmented options={fontSizeOptions}/>
                </FormPropLabel>
            </FormContainer>
        </>
    );
}