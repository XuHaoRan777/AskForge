import {IRichTextComponentProps, richTextComponentDefaultConfig} from "./type";
import {useMemo} from "react";
import {getDefaultValueByConfig} from "../func";
import React from "react";

export default function RichTextComponent(_props: IRichTextComponentProps) {

    const props = useMemo(() => {
            return {
                ...getDefaultValueByConfig(richTextComponentDefaultConfig),
                ..._props
            };
        }, [_props]);

    if(!props.content){
        return (
            <div id="placeholder" className="w-full h-20">
                请在编辑器中输⼊内容
            </div>
        );
    }else {
        return <div dangerouslySetInnerHTML={{ __html: props.content }} />;
    }
}