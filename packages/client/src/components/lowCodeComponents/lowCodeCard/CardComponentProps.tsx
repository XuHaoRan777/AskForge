import {cardComponentDefaultConfig, fillComponentPropsByConfig, ICardComponentProps} from "@lowcode/share";
import {useMemo} from "react";
import {FormContainer, FormPropLabel} from "../utils/components";
import {Input} from "antd";
import {FileModalInput} from "../utils";

export default function CardComponentProps(_props: ICardComponentProps) {

    const props = useMemo(() => {
        return fillComponentPropsByConfig(_props, cardComponentDefaultConfig);
    }, [_props]);

    return (
        <>
            <FormContainer layout={"vertical"} config={props} >
                <FormPropLabel
                    prop={props.title}
                    name={"title"}
                    label={"卡片标题"}
                >
                    <Input />
                </FormPropLabel>

                <FormPropLabel
                    prop={props.description}
                    name={"description"}
                    label={"卡片内容"}
                >
                    <Input />
                </FormPropLabel>

                <FormPropLabel
                    prop={props.coverImg}
                    name={"coverImg"}
                    label={"图片链接"}
                >
                    <FileModalInput type={"image"} />
                </FormPropLabel>
            </FormContainer>

        </>
    );
}