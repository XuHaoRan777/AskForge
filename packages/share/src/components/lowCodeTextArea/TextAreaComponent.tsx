import {ITextAreaComponentProps, textAreaComponentDefaultConfig} from "./type";
import {useMemo} from "react";
import {getDefaultValueByConfig} from "../func";
import React from "react";
import {Input} from "antd";

const { TextArea } = Input;

export default function TextAreaComponent(_props: ITextAreaComponentProps) {

    const props = useMemo(() => {
        return {
            ...getDefaultValueByConfig(textAreaComponentDefaultConfig),
            ..._props
        };
    }, [_props]);

    return (
        <div className={"space-y-2 p-4"}>
            <div>
                <span className={"text-lg font-bold "}>{props.title}</span>
            </div>
            <TextArea
                value={props.text}
                placeholder={props.placeholder}
                onChange={(event) => props.onUpdate(event.target.value)}
            />
        </div>
    )
}