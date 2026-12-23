import {ISelectComponentProps, selectComponentDefaultConfig} from "./type";
import {useMemo} from "react";
import {getDefaultValueByConfig} from "../func";
import {Select} from "antd";
import React from "react";


export default function SelectComponent(_props: ISelectComponentProps){

    const props = useMemo(() => {
        return {
            ...getDefaultValueByConfig(selectComponentDefaultConfig),
            ..._props
        };
    }, [_props]);

    // 过滤选项方法
    const filterOptionFc = (input: any, option: any) => {
        return (option?.label ?? '').toLowerCase().includes(input.toLowerCase());
    }

    return (
        <div className={"space-y-2 p-4"}>
            <div>
                <span className={"text-lg font-bold"}>{props.title}</span>
            </div>
            <Select
                className={"w-full"}
                {...(props.multiple && { mode: "multiple" })}
                {...(props.multiple && { maxCount: props.maxCount })}
                {...(props.filterable && { showSearch: true, filterOption: filterOptionFc})}
                placeholder={props.placeholder}
                value={props.defaultSelected}
                onChange={(value) => props.onUpdate(value)}
                options={
                    props.options.map((option) => (
                        {
                            key: option.id,
                            label: option.value,
                            value: option.id
                        }
                    ))
                }
            />
        </div>
    )
}