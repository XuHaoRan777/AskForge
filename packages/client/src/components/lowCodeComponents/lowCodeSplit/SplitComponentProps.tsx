import {fillComponentPropsByConfig, ISplitComponentProps, splitComponentDefaultConfig} from "@lowcode/share";
import {useMemo} from "react";
import {FormContainer, FormPropLabel} from "../utils/components";
import {Input, InputNumber, Segmented} from "antd";
import type {SegmentedLabeledOption} from "antd/es/segmented";

export default function SplitComponentProps(_props: ISplitComponentProps) {

    const props = useMemo(() => {
        return fillComponentPropsByConfig(_props, splitComponentDefaultConfig);
    }, [_props]);

    // 分割线类型选项
    const variantOptions: SegmentedLabeledOption[] = [
        {
            value: "solid",
            label: "实线"
        },
        {
            value: "dashed",
            label: "虚线"
        },
        {
            value: "dotted",
            label: "点状"
        }
    ];

    // 分割线文本位置选项
    const orientationOptions: SegmentedLabeledOption[] = [
        {
            value: "left",
            label: "左"
        },
        {
            value: "center",
            label: "中"
        },
        {
            value: "right",
            label: "右"
        }
    ];

    // 分割线样式选项
    const plainOptions = [
        {
            value: true,
            label: "普通"
        },
        {
            value: false,
            label: "粗体"
        }
    ];

    return (
        <FormContainer layout={"vertical"} config={props}>
            <FormPropLabel
                prop={props.text}
                name={"text"}
                label={"分割线文本:"}
            >
                <Input />
            </FormPropLabel>

            <FormPropLabel
                prop={props.variant}
                name={"variant"}
                label={"分割线类型:"}
            >
                <Segmented options={variantOptions} />
            </FormPropLabel>

            <FormPropLabel
                prop={props.orientation}
                name={"orientation"}
                label={"分割线文本位置:"}
            >
                <Segmented options={orientationOptions} />
            </FormPropLabel>

            <FormPropLabel
                prop={props.orientationMargin}
                name={"orientationMargin"}
                label={"分割线文本边距:"}
            >
                <InputNumber />
            </FormPropLabel>

            <FormPropLabel
                prop={props.plain}
                name={"plain"}
                label={"分割线样式:"}
            >
                <Segmented options={plainOptions} />
            </FormPropLabel>
        </FormContainer>
    );
}