import {IListComponentProps, listComponentDefaultConfig} from "./type";
import {useMemo} from "react";
import {getDefaultValueByConfig} from "../func";
import React from 'react';
import { Avatar, Empty, Listy } from 'antd';


export default function ListComponent(_props: IListComponentProps) {

    const props = useMemo(() => {
        return {
            ...getDefaultValueByConfig(listComponentDefaultConfig),
            ..._props,
        };
    }, [_props]);

    if (props.items.length === 0) {
        return <Empty />;
    }

    return (
        <Listy
            items={props.items}
            rowKey="id"
            itemRender={(item) => (
                <div className="flex items-start gap-4">
                    <Avatar src={item.avatar} />
                    <div className="min-w-0">
                        <a href={item.titleLink} target="_blank">{item.title}</a>
                        <div>{item.description}</div>
                    </div>
                </div>
            )}
        />
    );
}
