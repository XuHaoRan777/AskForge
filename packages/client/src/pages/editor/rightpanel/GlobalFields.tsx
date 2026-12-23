import {FC, useEffect} from "react";
import {TStorePage} from "../../../store";
import {observer} from "mobx-react-lite";
import {useStorePage} from "../../../hooks";
import {Form, Input, Segmented} from "antd";


const GlobalFields: FC<{ store: TStorePage }> = observer(({store}) => {

    const { updatePage } = useStorePage();
    const [form] = Form.useForm<TStorePage>();

    // store 变化时同步表单值，避免 initialValues 只在首次挂载时生效
    useEffect(() => {
        form.setFieldsValue({
            title: store.title,
            description: store.description,
            tdk: store.tdk,
            fillMode: store.fillMode,
        });
    }, [form, store.title, store.description, store.tdk, store.fillMode]);

    // 当输入框的值发生改变时同步更新 store 中的变量
    function handleValueChange(changeValues: Partial<TStorePage>) {
        updatePage(changeValues);
    }

    return(
        <Form
            form={form}
            layout={"vertical"}
            onValuesChange={handleValueChange}
        >
            <Form.Item label="填写模式" name="fillMode" extra="保存并发布后对访问者生效。">
                <Segmented block aria-label="填写模式" options={[{ label: '整页填写', value: 'all' }, { label: '逐题填写', value: 'step' }]} />
            </Form.Item>
            <Form.Item label={"页面标题:"} name="title">
                <Input />
            </Form.Item>

            <Form.Item label={"页面详情:"} name="description">
                <Input />
            </Form.Item>

            <Form.Item label={"页面关键字(以,分割)"} name="tdk">
                <Input />
            </Form.Item>
        </Form>
    );
});

export default GlobalFields;
