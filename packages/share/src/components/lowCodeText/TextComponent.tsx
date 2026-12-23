import {ITextComponentProps, textComponentDefaultConfig} from "./type";
import React, {useMemo} from "react";
import {getDefaultValueByConfig} from "../func";


export default function textComponent(_props: ITextComponentProps){

    const props = useMemo(() => {
        return {
            ...getDefaultValueByConfig(textComponentDefaultConfig),
            ..._props,
        }
    }, [_props]);

    // 文字大小选择变动时改变样式
    let [size, setSize] = React.useState("base");
    React.useEffect(() => {
        switch (props.size) {
            case "sm":
                setSize("text-sm");
                break;
            case "base":
                setSize("text-base");
                break;
            case "lg":
                setSize("text-lg");
                break;
            case "xl":
                setSize("text-xl");
                break;
            case "xs":
                setSize("text-xs");
                break;
        }
    }, [props.size]);

    return (
        <>
            <span className={size}>{props.title}</span>
        </>
    );
}