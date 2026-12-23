import {alertComponentDefaultConfig, IAlertComponentProps} from "./type";
import {useMemo} from "react";
import {getDefaultValueByConfig} from "../func";
import {Alert} from "antd";
import React from "react";


export default function AlertComponent(_props: IAlertComponentProps) {

    const props = useMemo(() => {
        return {
            ...getDefaultValueByConfig(alertComponentDefaultConfig),
            ..._props
        };
    }, [_props]);

    return (
        <Alert
            type={props.type}
            title={props.message}
            description={props.description}
            showIcon={props.showIcon}
            closable={props.closable}
        />
    );
}
