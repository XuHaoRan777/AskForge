import {cardComponentDefaultConfig, ICardComponentProps} from "./type";
import {useMemo} from "react";
import {getDefaultValueByConfig} from "../func";
import {Card} from "antd";
import React from "react";
import {resolveImagePlaceholder} from "../imagePlaceholder";

const { Meta } = Card;

export default function CardComponent(_props: ICardComponentProps) {

    // 当配置属性发生变化时，重置属性并且重新渲染组件
    const props = useMemo(() => {
        return {
            ...getDefaultValueByConfig(cardComponentDefaultConfig),
            ..._props,
        };
    },[_props]);

    return (
        <>
            <Card
                hoverable
                className={"w-full"}
                cover={<img src={resolveImagePlaceholder(props.coverImg)} alt={'cover_img'}/>}
            >
                <Meta title={props.title} description={props.description} />
            </Card>
        </>
    );
}
