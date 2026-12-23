import {Button, Form, FormItemProps, FormProps} from "antd";
import {DeleteOutlined} from '@ant-design/icons';
import {FC, ReactNode, useEffect, useMemo, useState} from "react";
import {objectOmit, TComponentPropsUnion, TransformedComponentConfig} from "@lowcode/share";
import {useStoreComponents} from "../../../hooks";
import {ulid} from "ulid";

// Form表单的子项二次封装判断是否该隐藏
interface IFormPropLabelProps extends FormItemProps {
    prop: {
        isHidden: boolean;
    };
}
export const FormPropLabel:FC<IFormPropLabelProps> = (props) => {
  // 如果 isHidden 为 true，则不展示该子项
  if(props.prop.isHidden){
      return null;
  }else{
      // 判断完后，删除 prop 属性，因为 antd 的 Form.Item 不需要 prop 属性
      return (
          <Form.Item {...objectOmit(props, ["prop"])}>
              {props.children}
          </Form.Item>
      );
  }
};

// Form表单最外层⼆次封装组件
interface IFormContainer extends FormProps {
    config: TransformedComponentConfig<Record<string, unknown>>;
    onValuesChangeAfter?: (
        changedValues: TComponentPropsUnion["props"]
    ) => void;
}
export const FormContainer: FC<IFormContainer> = (props) => {
    const [form] = Form.useForm();
    const { updateCurrentComponent } = useStoreComponents();

    // 将数据转成⼀维，⽅便设置表单数据 {src:{xxx}} => {src:'xxx'}
    const propValues = useMemo(
        () =>
            Object.entries(props.config)
                .map(([key, value]) => {
                    return { [key]: value.value };
                })
                .reduce((acc, cur) => {
                    return { ...acc, ...cur };
                }, {}),
        [props.config]
    );

    useEffect(() => {
        form.setFieldsValue({ ...propValues });
    }, [form, propValues]);

    // 表单值改变重新更新 store 中的值
    function handleValuesChange(
        changedValues: TComponentPropsUnion["props"]
    ) {
        updateCurrentComponent(changedValues);
        // ⼆维码组件的单独处理背景颜⾊
        props.onValuesChangeAfter?.(changedValues);
    }

    return (
        <Form
            form={form}
            layout={"vertical"}
            onValuesChange={handleValuesChange}
            {...objectOmit(props, ["onValuesChangeAfter"])}
        >
            {props.children as ReactNode}
        </Form>
    );
}

// 新增表单列表组件具体逻辑
interface FormListItemProps<T extends {id: string}> {
    index: number;
    isExpand: boolean;
    items: T[];
    children: ReactNode;
    onclick: () => void;
    keyName?: string;
    value?: string;
    onRemove?: () => void;
}

export const FormListItem: FC<FormListItemProps<{id: string}>> = (props) => {

    const {
        updateCurrentComponent,
    } = useStoreComponents();

    // 每项的值发生改变时触发事件修改 store 的值
    function handleValuesChange(changeValues: Record<string, unknown>) {
        // Edit the displayed item, preserving its identity and the rest of the list.
        updateCurrentComponent({
            [props.keyName ?? "items"]: props.items.map((item, index) =>
                index === props.index ? { ...item, ...changeValues } : item),
        });
    }

    const [form] = Form.useForm();

    // store 的数据改变触发 form 表单数据更新
    useEffect(() => {
        if (props.isExpand) {
            form.setFieldsValue({...props});
        }
    });

    return (
        <div className={"border my-1 p-2"} onClick={props.onclick}>
            {props.onRemove && <div className="mb-2 flex min-w-0 items-center justify-between gap-2">
                <span className="min-w-0 flex-1 truncate">{props.value}</span>
                <Button type="text" danger size="small" title="删除选项" aria-label={`删除选项 ${props.index + 1}`}
                    icon={<DeleteOutlined />} onClick={event => { event.stopPropagation(); props.onRemove?.(); }} />
            </div>}
            {
                props.isExpand ? (
                    <Form form={form} layout={"vertical"} onValuesChange={handleValuesChange}>
                        {props.children}
                    </Form>
                ) : (
                    <span className={"cursor-pointer flex items-center justify-center"}>
                        点击展开
                    </span>
                )
            }
        </div>
    );
}

// 新增列表组件
interface FormContainerWithListProps<
    T extends {id: string},
> {
    id: string;
    items: T[],
    children: ReactNode;
    newItemDefaultValue: T;
    keyName?: string;
    removable?: boolean;
}
export const FormContainerWithList: FC<FormContainerWithListProps<{id: string}>> = (props) => {

    const { updateCurrentComponent, setItemsExpandIndex } = useStoreComponents();
    const [expandIndex, setExpandIndex] = useState(0);

    // 新增或者切换轮播图的 id 变化重置第一项为展开
    useEffect(() => {
        setExpandIndex(0);
    }, [props.id]);

    useEffect(() => {
        setItemsExpandIndex(expandIndex);
    }, [expandIndex, setItemsExpandIndex]);

    // 添加新项按钮
    function addNewItem() {
        // 将新的数据更新 store
        updateCurrentComponent({
            [props.keyName ?? "items"]: [
                ...props.items,
                {
                    ...props.newItemDefaultValue,
                    id: ulid(),
                },
            ],
        });
    }

    function removeItem(id: string) {
        const items = props.items.filter(item => item.id !== id);
        updateCurrentComponent({ [props.keyName ?? "items"]: items });
        setExpandIndex(index => Math.max(0, Math.min(index, items.length - 1)));
    }

    return (
        <div className={"border-t pt-1"}>
            <Button type={"primary"} onClick={addNewItem}>
                添加新项
            </Button>
            {
                props.items.map((item, index) => {
                    return (
                        <FormListItem
                            {...item}
                            index={index}
                            key={item.id}
                            isExpand={expandIndex === index}
                            items={props.items}
                            onclick={() => setExpandIndex(index)}
                            keyName={props.keyName}
                            onRemove={props.removable ? () => removeItem(item.id) : undefined}
                        >
                            {props.children}
                        </FormListItem>
                    );
                })
            }
        </div>
    );
}
