import {useMemo} from "react";
import {
    defaultImageInfo,
    fillComponentPropsByConfig,
    ISwiperComponentProps,
    swiperComponentDefaultConfig
} from "@lowcode/share";
import {FormContainer, FormContainerWithList, FormPropLabel} from "../utils/components";
import {Form, Input, InputNumber, Segmented, Select, Switch} from "antd";
import type {SegmentedLabeledOption} from "antd/es/segmented";
import {fitOptions} from "../lowCodeImage";
import {FileModalInput} from "../utils";


export default function SwiperComponentProps(_props: ISwiperComponentProps) {
    const props = useMemo(() => {
        return fillComponentPropsByConfig(_props, swiperComponentDefaultConfig);
    },[_props]);

    // 面板指示点位置选项
    const dotPositionOptions = [
        {
            value: "bottom",
            label: "底部",
        },
        {
            value: "top",
            label: "顶部",
        },
        {
            value: "left",
            label: "左侧",
        },
        {
            value: "right",
            label: "右侧",
        }
    ];

    // 图片点击后方式选项
    const imageClickOptions :SegmentedLabeledOption[] = [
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
        <>
            {/*轮播图属性配置表单*/}
            <FormContainer
                config={props}
                layout={"vertical"}
            >
                <FormPropLabel
                    prop={props.interval}
                    label={"自动切换时间间隔（毫秒）"}
                    name={"interval"}
                >
                    <InputNumber placeholder={"请输入自动切换时间间隔（毫秒）"} />
                </FormPropLabel>

                <FormPropLabel
                    prop={props.autoPlay}
                    label={"是否自动切换"}
                    name={"autoPlay"}
                    valuePropName={"checked"}
                >
                    <Switch />
                </FormPropLabel>

                <FormPropLabel
                    prop={props.showIndicators}
                    label={"是否展示面板指示点"}
                    name={"showIndicators"}
                    valuePropName={"checked"}
                >
                    <Switch />
                </FormPropLabel>

                <FormPropLabel
                    prop={props.dotPosition}
                    label={"选择面板指示点位置"}
                    name={"dotPosition"}
                >
                    <Select options={dotPositionOptions} />
                </FormPropLabel>
            </FormContainer>

            {/*轮播图图片列表表单*/}
            <FormContainerWithList
                keyName = "images"
                id={props.id.value}
                items={props.images.value}
                newItemDefaultValue={defaultImageInfo}
            >
                <Form.Item label={"图片填充方式: 大小:"} name={"fit"}>
                    <Select options={fitOptions} />
                </Form.Item>

                <Form.Item label={"图片点击后方式:"} name={"handleClicked"}>
                    <Segmented options={imageClickOptions} />
                </Form.Item>

                <Form.Item label={"图片跳转地址:"} name={"link"}>
                    <Input/>
                </Form.Item>

                <Form.Item label={"图片地址:"} name={"url"}>
                    <FileModalInput type={"image"} />
                </Form.Item>
            </FormContainerWithList>

        </>
    );
}