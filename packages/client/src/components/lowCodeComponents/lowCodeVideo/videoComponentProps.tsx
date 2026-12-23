import {fillComponentPropsByConfig, IVideoComponentProps, videoComponentDefaultConfig} from "@lowcode/share";
import {useMemo} from "react";
import {FormContainer, FormPropLabel} from "../utils/components";
import {InputNumber, Switch} from "antd";
import {FileModalInput} from "../utils";


export default function VideoComponentProps(_props: IVideoComponentProps) {
    // 将书记转换成深层对象，方便逻辑处理
    const props = useMemo(() => {
        return fillComponentPropsByConfig(_props, videoComponentDefaultConfig);
    }, [_props]);

    return (
        <FormContainer layout={"vertical"} config={props}>
            <FormPropLabel
                prop={props.src}
                name={"src"}
                label={"视频地址:"}
            >
                <FileModalInput type={"video"}/>
            </FormPropLabel>

            <FormPropLabel
                prop={props.startTime}
                name={"startTime"}
                label={"初始播放时间（秒）:"}
            >
                <InputNumber />
            </FormPropLabel>

            <FormPropLabel
                prop={props.autoPlay}
                name={"autoplay"}
                label={"是否启用自动播放:"}
                valuePropName={"checked"}
            >
                <Switch />
            </FormPropLabel>

            <FormPropLabel
                prop={props.loop}
                name={"loop"}
                label={"是否启用循环播放:"}
                valuePropName={"checked"}
            >
                <Switch />
            </FormPropLabel>

            <FormPropLabel
                prop={props.muted}
                name={"muted"}
                label={"是否静音播放:"}
                valuePropName={"checked"}
            >
                <Switch />
            </FormPropLabel>
        </FormContainer>
    );
}