import {useMemo} from "react";
import {getDefaultValueByConfig} from "../func";
import {IImageComponentProps, imageComponentDefaultConfig} from "./type";
import React from "react";
import {resolveImagePlaceholder} from "../imagePlaceholder";


export default function ImageComponent(_props: IImageComponentProps) {

    // 当配置属性发生变化时，重置属性并且重新渲染组件
    const props = useMemo(() => {
        return {
            ...getDefaultValueByConfig(imageComponentDefaultConfig),
            ..._props,
        }
    }, [_props]);

    const img = (
        <img
            src={resolveImagePlaceholder(props.url)}
            alt={props.name}
            className={"w-full"}
            style={{ height: `${props.height}px`, objectFit: props.fit }}
        />
    );

    // 如果是点击事件，添加点击事件
    if(props.handleClicked === "open-url"){
        return (
            <a href={props.link} target={"_blank"} rel={"noreferrer"}>
                {img}
            </a>
        )
    }else {
        return img;
    }
}
