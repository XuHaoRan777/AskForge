import {IRadioComponentProps, radioComponentDefaultConfig} from "./type";
import {useMemo} from "react";
import {getDefaultValueByConfig} from "../func";
import React from "react";
import { Radio } from "antd";


export default function RadioComponent(_props: IRadioComponentProps){

    const props = useMemo(() => {
        return {
            ...getDefaultValueByConfig(radioComponentDefaultConfig),
            ..._props
        };
    }, [_props]);

    return (
        <div className={"space-y-2 p-4"}>
            <div>
                <span className={"text-lg font-bold "}>{props.title}</span>
            </div>
            <Radio.Group
                value={props.defaultRadio}
                onChange={(event) => props.onUpdate(event.target.value)}
            >
                {props.options.map((option) => (
                    <Radio key={option.id} value={option.id}>
                        {option.value}
                    </Radio>
                ))}
            </Radio.Group>
        </div>
    )
}