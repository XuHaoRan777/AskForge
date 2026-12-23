import EditorHeader from './editor/EditorHeader';
import EditorLeftPanel from './editor/EditorLeftPanel';
import EditorRightPanel from './editor/EditorRightPanel';
import EditorCanvas from './editor/EditorCanvas';
import { useStoreComponents } from '../hooks';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Button, Modal, Spin } from 'antd';
import { questionnaires } from '../api/questionnaires';
import { editorSession, resetEditor } from '../store/editorSession';
import { authStore } from '../hooks/useStoreAuth';
import PageShell from '../components/PageShell';
import './editor/editor.css';

type EditorPanel = 'components' | 'canvas' | 'properties';

export default function Editor() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const { storeComponents } = useStoreComponents();
  const [mobilePanel, setMobilePanel] = useState<EditorPanel>('canvas');
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [modal, holder] = Modal.useModal();
  useEffect(() => {
    let active = true;
    const token = authStore.token;
    setReady(false); setError('');
    if (editorSession.id !== id) resetEditor();
    void (async () => {
      try {
        const [detail, check] = await Promise.all([questionnaires.detail(id), questionnaires.editCheck(id)]);
        if (!active || authStore.token !== token) return;
        if (check.count) {
          modal.confirm({ title: '已有 ' + check.count + ' 份答卷，是否复制为新问卷草稿继续编辑', okText: '复制并编辑', cancelText: '取消',
            onCancel: () => navigate('/questionnaires'), onOk: async () => {
              const copy = await questionnaires.copy(id);
              if (active && authStore.token === token) navigate('/editor/' + copy.id);
            } });
          return;
        }
        if (editorSession.id !== id) resetEditor(id, detail.draft);
        setReady(true);
      } catch { if (active) setError('问卷不可用或加载失败，请返回列表重试'); }
    })();
    return () => { active = false; };
  }, [id, modal, navigate]);
  if (!ready) return <PageShell><main className="p-6 sm:p-8">{holder}{error ? <Alert type="error" title={error} action={<Button onClick={() => navigate('/questionnaires')}>返回列表</Button>} /> : <Spin />}</main></PageShell>;
  return <PageShell className="editor-shell editor-direction-one flex flex-col">{holder}
    <EditorHeader />
    <div className="grid grid-cols-3 gap-1 border-b border-slate-200 bg-white p-2 sm:hidden" role="group" aria-label="编辑器面板">
      {([['components', '组件'], ['canvas', '画布'], ['properties', '属性']] as const).map(([panel, label]) => <Button key={panel} type={mobilePanel === panel ? 'primary' : 'text'} aria-pressed={mobilePanel === panel} onClick={() => setMobilePanel(panel)}>{label}</Button>)}
    </div>
    <main className="editor-direction-one__panels">
      <div className={`editor-direction-one__components ${mobilePanel === 'components' ? 'flex' : 'hidden'} sm:flex`}><EditorLeftPanel /></div>
      <div className={`editor-direction-one__canvas ${mobilePanel === 'canvas' ? 'flex' : 'hidden'} sm:flex`}><div className="editor-direction-one__canvas-inner"><EditorCanvas store={storeComponents} /></div></div>
      <div className={`editor-direction-one__properties ${mobilePanel === 'properties' ? 'flex' : 'hidden'} sm:flex`}><EditorRightPanel /></div>
    </main>
  </PageShell>;
}
