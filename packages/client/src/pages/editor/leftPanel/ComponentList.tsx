import {FC, ReactNode} from "react";
import {Divider} from "antd";
import {
    CheckCircleOutlined,
    CheckSquareOutlined,
    CreditCardOutlined,
    DatabaseOutlined,
    EditOutlined,
    ExpandOutlined,
    FontColorsOutlined,
    FontSizeOutlined,
    FormOutlined,
    FundViewOutlined,
    MinusOutlined,
    PlaySquareOutlined,
    QrcodeOutlined,
    SplitCellsOutlined,
    UnorderedListOutlined,
    WarningOutlined
} from "@ant-design/icons";
import {useStoreComponents} from "../../../hooks";
import {TComponentTypes} from "@lowcode/share";

// 组件属性
interface ComponentProps {
    type: TComponentTypes;
    name: string;
    icon: ReactNode;
}


// 非文本组件列表
const components : ComponentProps[] = [
    {
        type: "video",
        name: "视频组件",
        icon: <PlaySquareOutlined />,
    },
    {
        type: "swiper",
        name: "轮播组件",
        icon: <SplitCellsOutlined />,
    },
    {
        type: "card",
        name: "卡片组件",
        icon: <CreditCardOutlined />,
    },
    {
        type: "list",
        name: "列表组件",
        icon: <UnorderedListOutlined />,
    },
    {
        type: "image",
        name: "图片组件",
        icon: <FundViewOutlined />,
    },
    {
        type: "titleText",
        name: "文本组件",
        icon: <FontSizeOutlined />,
    },
    {
        type: "split",
        name: "分割组件",
        icon: <MinusOutlined />,
    },
    {
        type: "richText",
        name: "富文本组件",
        icon: <FontColorsOutlined />,
    },
    {
        type: "qrcode",
        name: "二维码组件",
        icon: <QrcodeOutlined />,
    },
    {
        type: "empty",
        name: "空状态组件",
        icon: <ExpandOutlined />,
    },
    {
        type: "alert",
        name: "提示信息组件",
        icon: <WarningOutlined />,
    }
];

// 文本输入选择类组件
const componentByUserInput :  ComponentProps[] = [
    {
        type: "input",
        name: "输入框组件",
        icon: <EditOutlined />,
    },
    {
        type: "textArea",
        name: "文本域组件",
        icon: <FormOutlined />,
    },
    {
        type: "radio",
        name: "单选框组件",
        icon: <CheckCircleOutlined />,
    },
    {
        type: "checkbox",
        name: "多选框组件",
        icon: <CheckSquareOutlined />,
    },
    {
        type: "select",
        name: "下拉框组件",
        icon: <DatabaseOutlined />,
    }
];

// 公共样式组件
const EditorComponent: FC<ComponentProps> = ({name, icon, type}) => {
    const store = useStoreComponents();
    // 点击组件时将要展示的组件类型告诉 store
    function handleClick() {
        store.push(type);
    }

    return (
        <div onClick={handleClick} className={'border py-2 pl-2 w-full flex items-center gap-1 text-xs cursor-pointer select-none hover:border-blue-500'}>
            {icon}
            <span>{name}</span>
        </div>
    );
};

// 不同组件列表
function ComponentList(){

    return (
        <div>
            <div className={'grid grid-cols-2 items-center gap-2'}>
                {
                    components.map((item, index) => (
                        <EditorComponent key={index} {...item} />
                    ))
                }
            </div>
            <Divider />
            <div className={'grid grid-cols-2 items-center gap-2'}>
                {
                    componentByUserInput.map((item, index) => (
                        <EditorComponent key={index} {...item} />
                    ))
                }
            </div>
        </div>
    );
}

export default ComponentList;
