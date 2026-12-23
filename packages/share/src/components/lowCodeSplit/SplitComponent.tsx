import {Divider} from "antd";
import React, {useMemo} from "react";
import {ISplitComponentProps, splitComponentDefaultConfig} from "./type";
import {getDefaultValueByConfig} from "../func";


export default function SplitComponent(_props: ISplitComponentProps) {
    const props = useMemo(() => {
        return {
            ...getDefaultValueByConfig(splitComponentDefaultConfig),
            ..._props,
        };
    },[_props]);

    if(!props.text){
        return (
            <>
                <Divider
                    variant={props.variant}
                    plain={props.plain}
                />
            </>
        );
    }else {
        return (
            <>
                <Divider
                    variant={props.variant}
                    titlePlacement={props.orientation}
                    styles={{content: {margin: props.orientationMargin}}}
                    plain={props.plain}
                >
                    {/*<span className={"text-gray-500/80"}>{props.text}</span>*/}
                    <span style={{ color: "rgb(107 114 128 / 0.8)"}}>{props.text}</span>
                </Divider>
            </>
        );
    }
}
