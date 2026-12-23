import {IInputComponentProps, inputComponentDefaultConfig} from "./type";
import {useMemo} from "react";
import {getDefaultValueByConfig} from "../func";
import React from "react";
import {Input} from "antd";

export default function InputComponent(_props: IInputComponentProps) {

    const props = useMemo(() => {
        return {
            ...getDefaultValueByConfig(inputComponentDefaultConfig),
            ..._props
        };
    }, [_props]);

    return (
        <div className={"space-y-2 p-4"}>
            <div>
                <span className={"text-lg font-bold"}>{props.title}</span>
            </div>
            <Input
                value={props.text}
                placeholder={props.placeholder}
                onChange={(event) => props.onUpdate(event.target.value)}
            />
        </div>
    )
}