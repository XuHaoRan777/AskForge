import {emptyComponentDefaultConfig, IEmptyComponentProps} from "./type";
import {useMemo} from "react";
import {Empty} from "antd";
import React from "react";
import {getDefaultValueByConfig} from "../func";


export default function EmptyComponent(_props: IEmptyComponentProps){

    const props = useMemo(() => {
        return {
            ...getDefaultValueByConfig(emptyComponentDefaultConfig),
            ..._props,
        };
    }, [_props]);

    return (
        <>
            <Empty
                className={"flex flex-col items-center justify-center"}
                image={props.image || Empty.PRESENTED_IMAGE_DEFAULT}
                styles={{image: {
                    height: `${props.imageHeight}px`,
                    width: `${props.imageWidth}px`,
                    objectFit: props.imageObjectFit
                }}}
                description={props.description}
            />
        </>
    );
}
