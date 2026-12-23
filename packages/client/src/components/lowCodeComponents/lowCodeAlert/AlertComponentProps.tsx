import {alertComponentDefaultConfig, fillComponentPropsByConfig, IAlertComponentProps} from "@lowcode/share";
import {useMemo} from "react";
import {FormContainer, FormPropLabel} from "../utils/components";
import {Input, Select, Switch} from "antd";


export default function AlertComponentProps(_props: IAlertComponentProps){

    const props = useMemo(() => {
        return fillComponentPropsByConfig(_props, alertComponentDefaultConfig);
    }, [_props]);

    // 提示类型选项
    const alertTypeOptions = [
        {label: "成功", value: "success"},
        {label: "信息", value: "info"},
        {label: "警告", value: "warning"},
        {label: "错误", value: "error"},
    ];

    return (
        <FormContainer layout={"vertical"} config={props} >
            <FormPropLabel
                prop={props.type}
                name={"type"}
                label={"提示类型"}
            >
                <Select options={alertTypeOptions} />
            </FormPropLabel>

            <FormPropLabel
                prop={props.message}
                name={"message"}
                label={"提示信息"}
            >
                <Input />
            </FormPropLabel>

            <FormPropLabel
                prop={props.description}
                name={"description"}
                label={"详细描述"}
            >
                <Input />
            </FormPropLabel>

            <FormPropLabel
                prop={props.showIcon}
                name={"showIcon"}
                label={"显示图标"}
            >
                <Switch />
            </FormPropLabel>

            <FormPropLabel
                prop={props.closable}
                name={"closable"}
                label={"是否可以关闭"}
            >
                <Switch />
            </FormPropLabel>
        </FormContainer>
    );
}