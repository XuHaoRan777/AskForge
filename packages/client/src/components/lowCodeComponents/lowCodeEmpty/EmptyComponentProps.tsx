import {emptyComponentDefaultConfig, fillComponentPropsByConfig, IEmptyComponentProps} from "@lowcode/share";
import {useMemo} from "react";
import {FormContainer, FormPropLabel} from "../utils/components";
import {Input, InputNumber, Select} from "antd";
import {fitOptions} from "../lowCodeImage";
import {FileModalInput} from "../utils";


export default function EmptyComponentProps(_props: IEmptyComponentProps) {

    const props = useMemo(() => {
        return fillComponentPropsByConfig(_props ,emptyComponentDefaultConfig);
    }, [_props]);

    return (
        <FormContainer layout={"vertical"} config={props}>
            <FormPropLabel
                prop={props.description}
                name={"description"}
                label={"描述:"}
            >
                <Input />
            </FormPropLabel>

            <FormPropLabel
                prop={props.image}
                name={"image"}
                label={"图片:"}
            >
                <FileModalInput type={"image"} />
            </FormPropLabel>

            <FormPropLabel
                prop={props.imageObjectFit}
                name={"imageObjectFit"}
                label={"图片填充方式:"}
            >
                <Select options={fitOptions}/>
            </FormPropLabel>

            <FormPropLabel
                prop={props.imageHeight}
                name={"imageHeight"}
                label={"图片高度:"}
            >
                <InputNumber />
            </FormPropLabel>

            <FormPropLabel
                prop={props.imageWidth}
                name={"imageWidth"}
                label={"图片宽度:"}
            >
                <InputNumber />
            </FormPropLabel>

        </FormContainer>
    );
}