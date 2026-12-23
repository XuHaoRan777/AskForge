import {Tabs, TabsProps} from "antd";
import {useStoreComponents, useStorePage} from "../../hooks";
import GlobalFields from "./rightpanel/GlobalFields";
import ComponentFields from "./rightpanel/ComponentFields";
import EditorCollectionRange from '../../components/EditorCollectionRange';
import ThemeFields from './rightpanel/ThemeFields';
import ResultFields from './rightpanel/ResultFields';
import { editorSession } from '../../store/editorSession';


function EditorRightPanel() {

    const { store: storePage } = useStorePage();
    const { storeComponents: storeComps } = useStoreComponents();

    const items: TabsProps['items'] = [
        {
            key: 'componentDetail1',
            label: '组件属性',
            children: <ComponentFields store={storeComps} />,
        },
        {
            key: 'componentGlobal1',
            label: '全局属性',
            children: <><GlobalFields store={storePage} /><EditorCollectionRange /></>,
        },
        { key: 'theme', label: '品牌主题', children: <ThemeFields /> },
        { key: 'results', label: '结果卡', children: <ResultFields key={editorSession.id} /> },
    ];

    return (
    <div className="flex min-h-0 min-w-0 w-full flex-1 flex-col">
        <Tabs className="editor-properties-tabs" defaultActiveKey="componentDetail1" tabBarGutter={0} items={items} />
    </div>
  );
}

export default EditorRightPanel;

