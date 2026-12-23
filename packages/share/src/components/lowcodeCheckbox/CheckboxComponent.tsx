import {checkboxComponentDefaultConfig, ICheckBoxComponentProps} from "./type";
import {useMemo} from "react";
import {getDefaultValueByConfig} from "../func";
import React from "react";
import { Checkbox } from "antd";


export default function CheckboxComponent(_props: ICheckBoxComponentProps) {

    const props = useMemo(() => {
        return{
            ...getDefaultValueByConfig(checkboxComponentDefaultConfig),
            ..._props
        };
    }, [_props]);

    return (
        <div className={"space-y-2 p-4"}>
            <div>
                <span className={"text-lg font-bold "}>{props.title}</span>
            </div>
            <Checkbox.Group
                value={props.defaultChecked}
                onChange={(value) => props.onUpdate(value)}
                options={
                    props.options.map((option) => (
                        {
                            label: option.value,
                            value: option.id
                        }
                    ))
                }
            />
        </div>
    )
}