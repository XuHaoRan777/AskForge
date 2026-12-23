import {Tabs, TabsProps} from "antd";
import {AppstoreOutlined} from "@ant-design/icons";
import ComponentList from "./leftPanel/ComponentList";


function EditorLeftPanel() {

    const onChange = (key: string) => {
        console.log(key);
    };

    const items: TabsProps['items'] = [
        {
            key: 'left-component-list',
            label: '组件列表',
            icon: <AppstoreOutlined />,
            children: <ComponentList />,
        }
    ];

  return (
    <div>
        <Tabs defaultActiveKey="left-component-list" items={items} onChange={onChange} />
    </div>
  );
}

export default EditorLeftPanel;