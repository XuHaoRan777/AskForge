import React, {useMemo} from "react";
import {IQrCodeComponentProps, qrCodeComponentDefaultConfig} from "./type";
import {QRCode} from "antd";
import {getDefaultValueByConfig} from "../func";


export default function QrCodeComponent(_props: IQrCodeComponentProps){

    const props = useMemo(() => {
        return {
            ...getDefaultValueByConfig(qrCodeComponentDefaultConfig),
            ..._props
        };
    }, [_props]);

    return (
        <>
            <div className={"flex items-center justify-center p-1"}>
                <QRCode
                    value={props.value}
                    size={props.size}
                    color={props.color}
                    bgColor={props.bgColor}
                    bordered={props.bordered}
                    errorLevel={props.errorLevel}
                    icon={props.icon}
                    iconSize={props.iconSize}
                />
            </div>
        </>
    );
}