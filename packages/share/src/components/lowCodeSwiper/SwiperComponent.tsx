import {useMemo} from "react";
import {getDefaultValueByConfig} from "../func";
import {Carousel} from "antd";
import React from "react";
import {ImageComponent} from "../lowCodeImage";
import {ISwiperComponentProps, swiperComponentDefaultConfig} from "./type";

export default function SwiperComponent(_props: ISwiperComponentProps) {

    // 当配置属性发生变化时，重置属性并且重新渲染组件
    const props = useMemo(() => {
        return {
            ...getDefaultValueByConfig(swiperComponentDefaultConfig),
            ..._props,
        };
    }, [_props]);

  return (
    <Carousel
        autoplaySpeed={props.interval}
        autoplay={props.autoPlay}
        dots={props.showIndicators}
        dotPlacement={props.dotPosition === "left" ? "start" : props.dotPosition === "right" ? "end" : props.dotPosition}
    >
        {
            props.images.map((image, index) =>(
                <ImageComponent key={index} {...image}/>
            ))
        }
    </Carousel>
  );
}
