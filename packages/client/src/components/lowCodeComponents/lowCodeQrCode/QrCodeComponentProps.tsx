import {fillComponentPropsByConfig, IQrCodeComponentProps, qrCodeComponentDefaultConfig} from "@lowcode/share";
import {useMemo} from "react";
import {FormContainer, FormPropLabel} from "../utils/components";
import {ColorPicker, Input, InputNumber, Segmented} from "antd";
import {useStoreComponents} from "../../../hooks";


export default function QrCodeComponentProps(_props: IQrCodeComponentProps) {

    const props = useMemo(() => {
        return fillComponentPropsByConfig(_props ,qrCodeComponentDefaultConfig);
    }, [_props]);

    const { updateCurrentComponent } = useStoreComponents();

    // 判断是否改变了颜色和背景颜色的设定，暂时弃用
    // function handleValuesChangeAfter(changeValues: TQrCodeComponentConfig["props"]) {
    //
    // }

    // 是否有边框选项
    const borderedOptions = [
        {label: "有", value: true},
        {label: "无", value: false},
    ];

    // 纠错等级选项
    const errorLevelOptions = [
        {label: "L", value: "L"},
        {label: "M", value: "M"},
        {label: "Q", value: "Q"},
        {label: "H", value: "H"},
    ];

    return (
        <FormContainer
            layout={"vertical"}
            config={props}
            // onValuesChangeAfter={handleValuesChangeAfter}
        >
            <FormPropLabel
                prop={props.value}
                name={"value"}
                label={"二维码内容"}
            >
                <Input />
            </FormPropLabel>

            <FormPropLabel
                prop={props.size}
                name={"size"}
                label={"二维码大小"}
            >
                <InputNumber min={80} max={375} />
            </FormPropLabel>

            <FormPropLabel
                prop={props.color}
                name={"color"}
                label={"二维码颜色"}
            >
                <ColorPicker
                    showText
                    onChange={(color) => {
                        updateCurrentComponent({color: color.toHexString()});
                    }}
                />
            </FormPropLabel>

            <FormPropLabel
                prop={props.bgColor}
                name={"bgColor"}
                label={"背景颜色"}
            >
                <ColorPicker
                    showText
                    onChange={(color) => {
                        updateCurrentComponent({bgColor: color.toHexString()});
                    }}
                />
            </FormPropLabel>

            <FormPropLabel
                prop={props.bordered}
                name={"bordered"}
                label={"是否有边框"}
            >
                <Segmented options={borderedOptions} />
            </FormPropLabel>

            <FormPropLabel
                prop={props.icon}
                name={"icon"}
                label={"二维码图标"}
            >
                <Input />
            </FormPropLabel>

            <FormPropLabel
                prop={props.iconSize}
                name={"iconSize"}
                label={"图标大小"}
            >
                <InputNumber />
            </FormPropLabel>

            <FormPropLabel
                prop={props.errorLevel}
                name={"errorLevel"}
                label={"纠错级别"}
            >
                <Segmented options={errorLevelOptions} />
            </FormPropLabel>

        </FormContainer>
    );
}