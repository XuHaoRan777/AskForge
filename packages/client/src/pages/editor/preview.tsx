import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Button, Spin } from 'antd';
import { currentDraft, editorSession, resetEditor } from '../../store/editorSession';
import { questionnaires } from '../../api/questionnaires';
import ManagementHeader from '../../components/ManagementHeader';
import { authStore } from '../../hooks/useStoreAuth';
import PageShell, { PageContent } from '../../components/PageShell';
import DraftPreview from './DraftPreview';

export default observer(function Preview() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const [ready, setReady] = useState(editorSession.id === id);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    const token = authStore.token;
    if (editorSession.id !== id) {
      resetEditor(); setReady(false);
      void questionnaires.detail(id).then(detail => {
        if (active && authStore.token === token) {
          resetEditor(id, detail.draft);
          setReady(true);
        }
      }).catch(() => { if (active) setError('问卷不可用或加载失败'); });
    }
    return () => { active = false; };
  }, [id]);
  return <PageShell>
    <ManagementHeader title={'问卷预览 #' + id} />
    <PageContent className="preview-direction-one"><div className="preview-direction-one__heading"><div><span>预览</span><h1>问卷预览</h1></div><Button onClick={() => navigate('/editor/' + id)}>返回编辑</Button></div>
    <div className="preview-direction-one__frame">
      {error ? <Alert type="error" title={error} /> : !ready ? <Spin />
        : <DraftPreview key={`${id}:${editorSession.revision}`} content={currentDraft()} />}
    </div>
    </PageContent>
  </PageShell>;
});
