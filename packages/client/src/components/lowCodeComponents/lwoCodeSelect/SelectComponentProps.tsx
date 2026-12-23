import {fillComponentPropsByConfig, ISelectComponentProps, selectComponentDefaultConfig} from "@lowcode/share";
import {useEffect, useEffectEvent, useMemo} from "react";
import {FormContainer, FormContainerWithList, FormPropLabel} from "../utils/components";
import {App, Form, Input, InputNumber, Segmented, Select} from "antd";
import {useStoreComponents} from "../../../hooks";
import { editorPage } from '../../../store/editorSession';


export default function SelectComponentProps(_props: ISelectComponentProps) {
    const {message} = App.useApp();

    const props = useMemo(() => {
        return fillComponentPropsByConfig(_props, selectComponentDefaultConfig)
    }, [_props]);

    const { updateCurrentComponent } = useStoreComponents();

    // 添加新选项时默认显示的文本
    function getNewSelectItem() {
        return {
            id: "",
            value: `选项${props.options.value.length + 1}`
        }
    }

    const lines = editorPage.branching?.lines ?? [{ id: 'main', name: '主线', onFinish: 'return' as const }];
    const jumpOptions = [
        { value: '', label: '继续' },
        { value: 'end', label: '结束问卷' },
        ...lines.map(line => ({ value: line.id, label: line.name })),
    ];

    // 监听最大选择数量变动
    const syncMaxCount = useEffectEvent(() => {
        // 只有多选时才需要判断
        if (props.multiple.value) {
            // 最大选择数量不能超过选项数量
            if (props.maxCount.value > props.options.value.length) {
                message.warning("多选最大选择数量不能超过选项数量");
                updateCurrentComponent({
                    maxCount: props.options.value.length
                });
                return;
            }

            // 当默认选中项大于最大选择数量时，裁剪默认选中项
            if (props.defaultSelected.value.length > props.maxCount.value) {
                updateCurrentComponent({
                    defaultSelected: props.defaultSelected.value.slice(0, props.maxCount.value)
                });
            }
        }
    });
    useEffect(() => {
        syncMaxCount();
    }, [props.maxCount.value]);

    // 监听是否多选变动
    const syncMultiple = useEffectEvent(() => {
        // 是否多选变动时，都要改动默认选中项
        let defaultSelected = props.defaultSelected.value;
        if (props.multiple.value) {
            // 如果为多选，且默认选中项不是数组时，转为数组
            if (!Array.isArray(props.defaultSelected.value)) {
                defaultSelected = props.defaultSelected.value ? [props.defaultSelected.value] : [];
            }
        }else {
            // 如果是设置为单选，默认选中项需要设置为数组中的第一个或者为空
            defaultSelected = props.defaultSelected.value[0] ? [props.defaultSelected.value[0]] : [];
            // 更新最多选择为1
            updateCurrentComponent({
                maxCount: 1
            });
        }
        updateCurrentComponent({
            defaultSelected: defaultSelected
        });
        if (props.multiple.value) {
            updateCurrentComponent({
                options: props.options.value.map(option => {
                    const cleared: typeof option & { nextLine?: string } = { ...option };
                    delete cleared.nextLine;
                    return cleared;
                }),
            });
        }

    });
    useEffect(() => {
        syncMultiple();
    }, [props.multiple.value]);

    // 是否选项
    const trueOrFalseOptions = [
        {
            value: true,
            label: "是"
        },
        {
            value: false,
            label: "否"
        }
    ];

    return (
        <>
            <FormContainer layout={"vertical"} config={props}>
                <FormPropLabel
                    prop={props.title}
                    name={"title"}
                    label={"标题"}
                >
                    <Input />
                </FormPropLabel>

                <FormPropLabel
                    prop={props.placeholder}
                    name={"placeholder"}
                    label={"未选择时的提示"}
                >
                    <Input />
                </FormPropLabel>

                <FormPropLabel
                    prop={props.filterable}
                    name={"filterable"}
                    label={"是否可搜索选项"}
                >
                    <Segmented options={trueOrFalseOptions} />
                </FormPropLabel>

                <FormPropLabel
                    prop={props.multiple}
                    name={"multiple"}
                    label={"是否多选"}
                >
                    <Segmented options={trueOrFalseOptions} />
                </FormPropLabel>

                <FormPropLabel
                    prop={props.maxCount}
                    name={"maxCount"}
                    label={"多选时最大选择数量"}
                >
                    <InputNumber min={1} disabled={!props.multiple.value} />
                </FormPropLabel>

                <FormPropLabel
                    prop={props.defaultSelected}
                    name={"defaultSelected"}
                    label={"默认选中项"}
                >
                    <Select
                        placeholder={"请选择默认选项"}
                        {...(props.multiple.value && { mode: "multiple" })}
                        {...(props.multiple.value && { maxCount: props.maxCount.value })}
                        allowClear
                        showSearch
                        filterOption={(input, option) =>
                            (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                        }
                        options={
                            props.options.value.map((item) => {
                                return {
                                    key: item.id,
                                    value: item.id,
                                    label: item.value
                                }
                            })
                        }
                    />
                </FormPropLabel>
            </FormContainer>

            {/*  下拉框选项新增表单  */}
            <FormContainerWithList
                keyName="options"
                id={props.id.value}
                items={props.options.value}
                newItemDefaultValue={getNewSelectItem()}
                removable
            >
                <Form.Item label="选项名称：" name="value">
                    <Input />
                </Form.Item>
                {!props.multiple.value && <Form.Item label="跳转" name="nextLine" normalize={value => value || undefined}
                    getValueProps={value => ({ value: value ?? '' })}>
                    <Select allowClear placeholder="继续" options={jumpOptions} />
                </Form.Item>}
            </FormContainerWithList>
        </>
    )
}
