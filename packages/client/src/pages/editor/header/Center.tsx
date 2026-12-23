import { App, Button, Modal, Space } from 'antd';
import type { ReactNode } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useState } from 'react';
import { questionnaires } from '../../../api/questionnaires';
import { currentDraft } from '../../../store/editorSession';
import { questionnaireBranchingError, questionnaireResultConditionError, questionnaireResultError } from '@lowcode/share';
import AiDraftButton from '../AiDraftButton';

export default function Center() {
  const { message } = App.useApp();
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);
  const [modal, holder] = Modal.useModal();
  async function save(publish = false) {
    const content = currentDraft();
    const ruleErrors: string[] = [];
    content.resultConfig?.rules.forEach((rule, ruleIndex) => {
      if (!rule.title.trim()) ruleErrors.push(`规则 ${ruleIndex + 1}：结果标题必填`);
      if (rule.conditions.length === 0) ruleErrors.push(`规则 ${ruleIndex + 1}：至少需要一个条件`);
      rule.conditions.forEach((condition, conditionIndex) => {
        const conditionError = questionnaireResultConditionError(condition, content.components, content.branching);
        if (conditionError) ruleErrors.push(`规则 ${ruleIndex + 1} 条件 ${conditionIndex + 1}：${conditionError}`);
      });
    });
    if (ruleErrors.length) {
      modal.error({ title: '请先完善结果规则', content: <ul className="editor-result-save-errors">
        {ruleErrors.map((ruleError, index) => <li key={index}>{ruleError}</li>)}
      </ul> as ReactNode });
      return;
    }
    const error = questionnaireResultError(content.resultConfig, content.components, content.branching);
    if (error) { message.error(error); return; }
    const branchingError = questionnaireBranchingError(content.branching, content.components);
    if (branchingError) { message.error(branchingError); return; }
    setBusy(true);
    try {
      await questionnaires.save(id, content);
      if ((location.state as { newlyCreated?: boolean } | null)?.newlyCreated) {
        // 先更新卸载清理标记，避免保存后的离开动作删除已保存问卷。
        window.history.replaceState({ ...window.history.state, usr: { newlyCreated: false } }, '');
        navigate(location.pathname, { replace: true, state: { newlyCreated: false } });
      }
      if (publish) { await questionnaires.publish(id); navigate('/release/' + id); }
      else message.success('草稿已保存');
    } catch (error) {
      const status = (error as { response?: { status: number } }).response?.status;
      if (status === 409) modal.confirm({ title: '已有答卷，是否将当前编辑内容复制为新问卷草稿继续编辑', okText: '复制当前内容', cancelText: '取消',
        onOk: async () => { const copy = await questionnaires.copy(id, content); navigate('/editor/' + copy.id); } });
    } finally { setBusy(false); }
  }
  return <Space>{holder}
    <AiDraftButton id={id} disabled={busy} />
    <Button onClick={() => navigate('/preview/' + id)}>预览</Button>
    <Button className="editor-save-button" loading={busy} onClick={() => void save()}>保存草稿</Button>
    <Button className="editor-publish-button" type="primary" loading={busy} onClick={() => void save(true)}>发布</Button>
  </Space>;
}
