import {useMemo} from "react";
import type { SegmentedLabeledOption } from "antd/es/segmented";
import {fillComponentPropsByConfig, IImageComponentProps, imageComponentDefaultConfig} from "@lowcode/share";
import {FormContainer, FormPropLabel} from "../utils/components";
import {Input, InputNumber, Segmented, Select} from "antd";
import {FileModalInput} from "../utils";


// eslint-disable-next-line react-refresh/only-export-components
export const fitOptions = [
    {
        value: "contain",
        label: "包含",
    },
    {
        value: "cover",
        label: "覆盖",
    },
    {
        value: "fill",
        label: "填充",
    },
    {
        value: "none",
        label: "无",
    },
    {
        value: "scale-down",
        label: "缩小",
    },
    {
        value: "initial",
        label: "默认",
    },
    {
        value: "revert",
        label: "恢复",
    },
    {
        value: "unset",
        label: "重置",
    }
];

export default function ImageComponentProps(_props: IImageComponentProps) {
    const props = useMemo(() => {
        return fillComponentPropsByConfig(_props, imageComponentDefaultConfig);
    }, [_props]);

    const handleClickedOptions :SegmentedLabeledOption[] = [
        {
            value: "open-url",
            label: "跳转链接"
        },
        {
            value: "none",
            label: "无"
        }
    ];

    return (
        <FormContainer layout={"vertical"} config={props}>
            <FormPropLabel
                prop={props.name}
                name={"name"}
                label={"图片名称:"}
            >
                <Input />
            </FormPropLabel>

            <FormPropLabel
                prop={props.height}
                name={"height"}
                label={"图片大小:"}
            >
                <InputNumber />
            </FormPropLabel>

            <FormPropLabel
                prop={props.fit}
                name={"fit"}
                label={"图片填充方式:"}
            >
                <Select options={fitOptions}/>
            </FormPropLabel>

            <FormPropLabel
                prop={props.handleClicked}
                name={"handleClicked"}
                label={"图片点击效果:"}
            >
                <Segmented options={handleClickedOptions}/>
            </FormPropLabel>

            <FormPropLabel
                name={"link"}
                prop={props.link}
                label={"图片跳转地址:"}
            >
                <Input />
            </FormPropLabel>

            <FormPropLabel
                prop={props.url}
                name={"url"}
                label={"图片地址:"}
            >
                <FileModalInput type={"image"} />
            </FormPropLabel>
        </FormContainer>
    );
}