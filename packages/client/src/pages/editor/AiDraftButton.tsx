import { useEffect, useRef, useState } from 'react';
import { Alert, App, Button, Checkbox, Empty, Form, Input, InputNumber, Modal, Select, Spin, Tabs, Tag } from 'antd';
import { observer } from 'mobx-react-lite';
import { toJS } from 'mobx';
import { calculateQuestionnaireResult, hasQuestionnaireValue, questionnaireResultError,
  QuestionnaireEndPage, QuestionnaireThemeFrame, QuestionnaireWelcomePage, resolveQuestionnaireLifecyclePages,
  type QuestionnaireAiDraft, type QuestionnaireAiDraftPageCopy,
  type QuestionnaireAiDraftRequest, type QuestionnaireAiResultQuestion, type QuestionnaireResultConfig,
  type QuestionnaireResultCondition, type QuestionnaireResultRule,
  type QuestionnaireTheme } from '@lowcode/share';
import { questionnaires } from '../../api/questionnaires';
import { authStore } from '../../hooks/useStoreAuth';
import { currentDraft, editorPage, editorSession, resetEditor } from '../../store/editorSession';
import { generateComponent } from './componentRenderer';
import './ai-draft.css';

function generationError(error: unknown) {
  const failure = error as { response?: { data?: { msg?: string } }; code?: string; message?: string } | null;
  if (failure?.response?.data?.msg) return failure.response.data.msg;
  if (failure?.code === 'ECONNABORTED') return '等待 AI 生成超时，请重试';
  return failure?.message || 'AI 草稿生成失败，请重试';
}

function mergePageCopy(value: QuestionnaireTheme | undefined, pageCopy?: QuestionnaireAiDraftPageCopy): QuestionnaireTheme {
  const theme = value ?? { preset: 'ocean' as const };
  if (!pageCopy) return theme;
  const pages = resolveQuestionnaireLifecyclePages(theme);
  return {
    ...theme,
    ...(pageCopy.welcomeText !== undefined ? {
      welcomeText: pageCopy.welcomeText,
      welcomePage: { ...pages.welcomePage, enabled: true, buttonText: pageCopy.welcomeButtonText },
    } : {}),
    ...(pageCopy.thankYouText !== undefined ? {
      endPage: { ...pages.endPage, enabled: true, thankYouText: pageCopy.thankYouText },
    } : {}),
  };
}

function resultQuestions(draft: QuestionnaireAiDraft): QuestionnaireAiResultQuestion[] {
  return draft.components.flatMap(component => {
    if (!['radio', 'checkbox', 'select'].includes(component.type)) return [];
    return [{ id: component.id, type: component.type as QuestionnaireAiResultQuestion['type'],
      title: String(component.options.title ?? ''),
      multiple: component.type === 'checkbox' || (component.type === 'select' && component.options.multiple === true),
      options: (component.options.options ?? []).map((option: { id: string; value: string }) => ({ id: option.id, value: option.value })) }];
  });
}

function resultComponents(draft: QuestionnaireAiDraft) {
  return draft.components.filter(component => ['radio', 'checkbox', 'select'].includes(component.type))
    .map(component => ({ id: component.id, type: component.type, options: component.options }));
}

export default observer(function AiDraftButton({ id, disabled }: { id: number; disabled?: boolean }) {
  const { revision } = editorSession;
  const token = authStore.token;
  const { message } = App.useApp();
  const [form] = Form.useForm<QuestionnaireAiDraftRequest>();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [candidate, setCandidate] = useState<QuestionnaireAiDraft | null>(null);
  const [requestedResults, setRequestedResults] = useState(false);
  const [trialAnswers, setTrialAnswers] = useState<Record<string, string | string[]>>({});
  const [mainTab, setMainTab] = useState('settings');
  const [previewTab, setPreviewTab] = useState('questions');
  const [resultsTab, setResultsTab] = useState('rules');
  const active = useRef(false);
  const pending = useRef<AbortController | null>(null);

  useEffect(() => {
    active.current = true;
    pending.current?.abort();
    pending.current = null;
    setOpen(false); setBusy(false); setCandidate(null); setRequestedResults(false); setTrialAnswers({}); setError('');
    setMainTab('settings');
    return () => { active.current = false; pending.current?.abort(); };
  }, [id, revision, token]);

  function isCurrentSession() {
    return active.current && editorSession.id === id && editorSession.revision === revision && authStore.token === token;
  }

  function close() {
    pending.current?.abort();
    pending.current = null;
    setOpen(false); setBusy(false); setCandidate(null); setRequestedResults(false); setTrialAnswers({}); setError('');
    setMainTab('settings');
  }

  async function generate(values: QuestionnaireAiDraftRequest) {
    if (pending.current || !isCurrentSession()) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true); setError(''); setCandidate(null); setTrialAnswers({});
    setRequestedResults(values.generateResults === true); setPreviewTab('questions'); setResultsTab('rules');
    try {
      const request: QuestionnaireAiDraftRequest = {
        prompt: values.prompt.trim(), questionCount: values.questionCount,
        ...(values.enhanceLayout ? { enhanceLayout: true } : {}),
        ...(values.generateWelcomePage ? { generateWelcomePage: true } : {}),
        ...(values.generateEndPage ? { generateEndPage: true } : {}),
        ...(values.generateResults ? { generateResults: true, resultCount: values.resultCount } : {}),
      };
      const draft = await questionnaires.aiDraft(id, request, controller.signal);
      if (isCurrentSession() && pending.current === controller) {
        setCandidate(draft);
        setMainTab('preview');
      }
    } catch (failure) {
      if (isCurrentSession() && pending.current === controller && !controller.signal.aborted) setError(generationError(failure));
    } finally {
      if (isCurrentSession() && pending.current === controller) { pending.current = null; setBusy(false); }
    }
  }

  function updateCandidateResults(change: Partial<QuestionnaireResultConfig>) {
    setCandidate(current => current?.resultConfig
      ? { ...current, resultConfig: { ...current.resultConfig, ...change } }
      : current);
  }

  function updateCandidateScore(componentId: string, optionId: string, score: number | null) {
    const config = candidate?.resultConfig;
    if (!config) return;
    const optionScores = config.optionScores.filter(rule => !(rule.componentId === componentId && rule.optionId === optionId));
    if (score !== null) optionScores.push({ componentId, optionId, score });
    updateCandidateResults({ optionScores });
  }

  function updateCandidateRule(index: number, change: Partial<QuestionnaireResultRule>) {
    const rules = candidate?.resultConfig?.rules;
    if (!rules) return;
    updateCandidateResults({ rules: rules.map((rule, current) => current === index ? { ...rule, ...change } : rule) });
  }

  function updateCandidateCondition(ruleIndex: number, conditionIndex: number, condition: QuestionnaireResultCondition) {
    const rule = candidate?.resultConfig?.rules[ruleIndex];
    if (!rule) return;
    updateCandidateRule(ruleIndex, { conditions: rule.conditions.map((current, index) => index === conditionIndex ? condition : current) });
  }

  function apply(withResults = false) {
    if (!candidate || !isCurrentSession()) return;
    if (withResults && (!candidate.resultConfig || questionnaireResultError(candidate.resultConfig, candidate.components))) return;
    const { desc, theme, fillMode } = currentDraft();
    const { pageCopy, resultConfig, ...draft } = candidate;
    // Keep the current page detail; the generation prompt/model description is not answer content.
    // Rebuild editor identities, selection and undo state; only validated candidate results follow new questions.
    resetEditor(id, { ...draft, ...(withResults && resultConfig ? { resultConfig } : {}), desc,
      theme: mergePageCopy(theme, pageCopy), fillMode });
    close();
    message.success('AI 草稿已应用，请检查并保存草稿');
  }

  const candidateTheme = candidate ? mergePageCopy(toJS(editorPage.theme), candidate.pageCopy) : undefined;
  const candidateLifecycle = candidateTheme ? resolveQuestionnaireLifecyclePages(candidateTheme) : undefined;
  const scoreQuestions = candidate ? resultQuestions(candidate) : [];
  const scoreComponents = candidate ? resultComponents(candidate) : [];
  const resultConfig = candidate?.resultConfig;
  const rulesError = resultConfig
    ? questionnaireResultError(resultConfig, scoreComponents)
    : undefined;
  const trialComplete = scoreQuestions.length > 0 && scoreQuestions.every(question => hasQuestionnaireValue(trialAnswers[question.id]));
  const trialResult = resultConfig && !rulesError && trialComplete
    ? calculateQuestionnaireResult(resultConfig, scoreComponents, trialAnswers)
    : null;
  const canApplyResults = !!resultConfig && !rulesError;
  const missingResults = !!candidate && requestedResults && !resultConfig;

  const generatingDraft = busy && !candidate;
  const statusText = error || (generatingDraft ? requestedResults ? '正在生成问卷与结果分类，请稍候…' : '正在生成候选草稿，请稍候…'
    : rulesError ? `结果规则需要调整：${rulesError}`
    : missingResults ? '问卷候选已完成，本次未生成有效结果分类，可仅应用问卷。'
    : resultConfig ? `问卷与结果分类已生成，共 ${resultConfig.rules.length + 1} 类（包含默认结果）`
    : candidate ? '问卷候选已完成，可切换预览，确认后应用。' : '先填写需求，再生成候选；应用前不会修改当前问卷。');
  const statusError = !!error || missingResults || !!rulesError;

  return <>
    <Button disabled={disabled} onClick={() => setOpen(true)}>AI 生成草稿</Button>
    <Modal title="AI 生成草稿" open={open} onCancel={close} width={1000} centered
      className="ai-draft-modal" classNames={{ container: 'ai-draft-dialog', header: 'ai-draft-header',
        body: 'ai-draft-body', footer: 'ai-draft-footer' }}
      destroyOnHidden mask={{ closable: false }} footer={<>
        <p className="ai-draft-apply-note">应用将替换当前标题、TDK 和全部题目；仅应用问卷会清空旧结果规则。保留页面详情、主题与填写模式，应用后仍需手动保存和发布。</p>
        <div className="ai-draft-actions" aria-label="候选操作">
          <Button onClick={close}>取消</Button>
          <Button type={mainTab === 'settings' ? 'primary' : 'default'} loading={generatingDraft}
            disabled={busy || disabled || mainTab !== 'settings'} onClick={() => form.submit()}>生成候选草稿</Button>
          <Button type={candidate && !resultConfig ? 'primary' : 'default'} disabled={disabled || busy || !candidate}
            onClick={() => apply(false)}>仅应用问卷</Button>
          {resultConfig && <Button type="primary" disabled={disabled || busy || !canApplyResults}
            onClick={() => apply(true)}>应用问卷与结果</Button>}
        </div>
      </>}>
      <div className={`ai-draft-status${statusError ? ' ai-draft-status--error' : ''}`}>
        <div className="ai-draft-progress">
          <Tag color={generatingDraft ? 'processing' : candidate ? 'success' : error ? 'error' : 'default'}>
            候选{generatingDraft ? '生成中' : candidate ? '已完成' : error ? '未完成' : '待生成'}
          </Tag>
          {busy && <Spin size="small" />}
        </div>
        <p role="status" aria-live="polite">{statusText}</p>
      </div>
      <Tabs className="ai-draft-tabs ai-draft-main-tabs" activeKey={mainTab} onChange={setMainTab}
        animated={{ inkBar: true, tabPane: false }} items={[
          { key: 'settings', label: '生成设置', forceRender: true, children: <div className="ai-draft-scroll">
            <div className="ai-draft-section-heading"><h3>描述你想创建的问卷</h3>
              <p>问卷和所选结果分类一起生成。重新生成会替换本次候选。</p></div>
              <Form form={form} layout="vertical" initialValues={{ prompt: '', questionCount: 5, enhanceLayout: false,
                generateWelcomePage: false, generateEndPage: false, generateResults: false, resultCount: 3 }}
                onFinish={values => void generate(values)} disabled={busy}>
                <Form.Item name="prompt" label="问卷需求" rules={[{ validator: (_, value: unknown) =>
                  typeof value === 'string' && value.trim() && Array.from(value).length <= 2000
                    ? Promise.resolve() : Promise.reject(new Error('请输入 1～2000 字的问卷需求')) }]}>
                  <Input.TextArea rows={4} placeholder="例如：了解新员工的入职体验，包含流程、培训和改进建议"
                    count={{ show: true, max: 2000, strategy: value => Array.from(value).length }} />
                </Form.Item>
                <Form.Item name="questionCount" label="输入题数量" rules={[{ validator: (_, value: unknown) =>
                  typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 20
                    ? Promise.resolve() : Promise.reject(new Error('请选择 1～20 道输入题')) }]}>
                  <InputNumber min={1} max={20} precision={0} />
                </Form.Item>
                <Form.Item name="enhanceLayout" valuePropName="checked"><Checkbox>增强非填写组件排版</Checkbox></Form.Item>
                <Form.Item name="generateWelcomePage" valuePropName="checked"><Checkbox>生成欢迎页文案</Checkbox></Form.Item>
                <Form.Item name="generateEndPage" valuePropName="checked"><Checkbox>生成结束页文案</Checkbox></Form.Item>
                <Form.Item name="generateResults" valuePropName="checked"><Checkbox>生成结果分类</Checkbox></Form.Item>
                <p className="ai-draft-settings-hint">勾选后可设置结果总数量（含默认结果）。分类要求请写在上方问卷需求中。</p>
                <Form.Item noStyle shouldUpdate={(previous, current) => previous.generateResults !== current.generateResults}>
                  {({ getFieldValue }) => <fieldset className="ai-draft-result-settings" disabled={!getFieldValue('generateResults') || busy}>
                    <Form.Item name="resultCount" label="结果总数量" rules={[{ validator: (_, value: unknown) =>
                      !form.getFieldValue('generateResults') || (typeof value === 'number' && Number.isSafeInteger(value) && value >= 2 && value <= 10)
                        ? Promise.resolve() : Promise.reject(new Error('结果分类总数量须为 2～10 类')) }]}>
                      <InputNumber disabled={!getFieldValue('generateResults') || busy} min={2} max={10} precision={0} />
                    </Form.Item>
                  </fieldset>}
                </Form.Item>
              </Form>

          </div> },
          { key: 'preview', label: '问卷预览', disabled: !candidate, children: candidate &&
            <Tabs className="ai-draft-tabs ai-draft-subtabs" activeKey={previewTab} onChange={setPreviewTab}
              animated={{ inkBar: true, tabPane: false }} items={[
                { key: 'questions', label: '问卷内容', children: <div className="ai-draft-scroll">
                  <p className="ai-draft-metadata">{candidate.components.length} 个组件 · TDK：{candidate.tdk || '未设置'}</p>
                  <section aria-label="AI 候选预览" className="ai-draft-page-preview">
                    <div inert>
                      <QuestionnaireThemeFrame theme={candidateTheme} title={candidate.page_name} description={currentDraft().desc}>
                        {candidate.components.map(component => generateComponent({ id: component.id, type: component.type, props: component.options }))}
                      </QuestionnaireThemeFrame>
                    </div>
                  </section>

                </div> },
                { key: 'welcome', label: '欢迎页', disabled: candidate.pageCopy?.welcomeText === undefined,
                  children: <div className="ai-draft-scroll"><section aria-label="生成页面预览" className="ai-draft-page-preview">
                    <QuestionnaireWelcomePage theme={candidateTheme} title={candidate.page_name}
                      layout={candidateLifecycle?.welcomePage.layout}
                      buttonText={candidate.pageCopy?.welcomeButtonText} startDisabled onStart={() => undefined} />
                  </section></div> },
                { key: 'end', label: '结束页', disabled: candidate.pageCopy?.thankYouText === undefined,
                  children: <div className="ai-draft-scroll"><section aria-label="结束页预览" className="ai-draft-page-preview">
                    <QuestionnaireEndPage theme={candidateTheme} layout={candidateLifecycle?.endPage.layout}
                      thankYouText={candidate.pageCopy?.thankYouText} />
                  </section></div> },
              ]} /> },
          { key: 'results', label: '结果分类', disabled: !candidate || (!requestedResults && !resultConfig),
            children: resultConfig ? <section aria-label="结果规则与试算" className="ai-draft-result-panel">
              <Tabs className="ai-draft-tabs ai-draft-subtabs" activeKey={resultsTab} onChange={setResultsTab}
                animated={{ inkBar: true, tabPane: false }} items={[
                  { key: 'rules', label: '结果规则', children: <div className="ai-draft-scroll">
                    <div className="ai-draft-section-heading"><h3>检查分类与说明</h3><p>同一规则须满足全部条件，按顺序采用第一条命中规则；未命中时归入默认结果。规则仅供创建者查看。</p></div>
                    {rulesError && <Alert className="mb-4" type="error" showIcon title={rulesError} />}
                    <div className="ai-draft-rule-grid">
                      {resultConfig.rules.map((rule, ruleIndex) => <fieldset key={ruleIndex} className="min-w-0 rounded border border-slate-200 p-3">
                        <legend className="px-1 text-sm font-medium">规则 {ruleIndex + 1}</legend>
                        <Form.Item label="结果标题" required><Input aria-label={`候选规则${ruleIndex + 1}标题`} value={rule.title}
                          onChange={event => updateCandidateRule(ruleIndex, { title: event.target.value })} /></Form.Item>
                        <Form.Item label="结果说明"><Input.TextArea rows={2} aria-label={`候选规则${ruleIndex + 1}说明`} value={rule.description ?? ''}
                          onChange={event => updateCandidateRule(ruleIndex, { description: event.target.value })} /></Form.Item>
                        {rule.conditions.map((condition, conditionIndex) => {
                          const label = `候选规则${ruleIndex + 1}条件${conditionIndex + 1}`;
                          const question = condition.kind === 'option' ? scoreQuestions.find(item => item.id === condition.componentId) : undefined;
                          return <fieldset key={conditionIndex} className="ai-draft-condition">
                            <legend>条件 {conditionIndex + 1} · {condition.kind === 'score' ? '总分范围' : '选项条件'}</legend>
                            {condition.kind === 'score' ? <div className="grid grid-cols-2 gap-3">
                              <Form.Item label="最小分"><InputNumber aria-label={`${label}最小分`} min={0} precision={0} value={condition.min}
                                onChange={min => updateCandidateCondition(ruleIndex, conditionIndex, { ...condition, min: min ?? -1 })} /></Form.Item>
                              <Form.Item label="最大分"><InputNumber aria-label={`${label}最大分`} min={0} precision={0} value={condition.max}
                                onChange={max => updateCandidateCondition(ruleIndex, conditionIndex, { ...condition, max: max ?? -1 })} /></Form.Item>
                            </div> : <>
                              <Form.Item label="题目"><Select aria-label={`${label}题目`} value={condition.componentId}
                                options={scoreQuestions.map(item => ({ value: item.id, label: item.title }))}
                                onChange={componentId => updateCandidateCondition(ruleIndex, conditionIndex, { ...condition, componentId, optionId: '' })} /></Form.Item>
                              <Form.Item label="选项"><Select aria-label={`${label}选项`} value={condition.optionId || undefined}
                                options={question?.options.map(option => ({ value: option.id, label: option.value })) ?? []}
                                onChange={optionId => updateCandidateCondition(ruleIndex, conditionIndex, { ...condition, optionId })} /></Form.Item>
                            </>}
                          </fieldset>;
                        })}
                      </fieldset>)}
                      <fieldset className="min-w-0 rounded border border-slate-200 p-3">
                        <legend className="px-1 text-sm font-medium">默认结果</legend>
                        <Form.Item label="默认结果标题" required><Input aria-label="候选默认结果标题" value={resultConfig.fallback.title}
                          onChange={event => updateCandidateResults({ fallback: { ...resultConfig.fallback, title: event.target.value } })} /></Form.Item>
                        <Form.Item label="默认结果说明"><Input.TextArea rows={2} aria-label="候选默认结果说明" value={resultConfig.fallback.description ?? ''}
                          onChange={event => updateCandidateResults({ fallback: { ...resultConfig.fallback, description: event.target.value } })} /></Form.Item>
                      </fieldset>

                    </div>
                  </div> },
                  { key: 'scores', label: '选项分值', children: <div className="ai-draft-scroll">
                    <div className="ai-draft-section-heading"><h3>调整每个选项的分值</h3><p>多选题累加所选分值，文本与展示组件不计分。</p></div>
                    <div className="ai-draft-score-grid">
                      {scoreQuestions.map(question => <fieldset key={question.id} className="min-w-0 rounded border border-slate-200 p-3">
                        <legend className="max-w-full px-1 text-sm font-medium">{question.title}</legend>
                        {question.options.map((option, index) => <label key={option.id} className="ai-draft-score-row">
                          <span>{option.value}</span>
                          <InputNumber style={{ width: '100%' }} aria-label={`${question.title} 选项${index + 1}分值`} min={0} max={100} precision={0}
                            value={resultConfig.optionScores.find(rule => rule.componentId === question.id && rule.optionId === option.id)?.score ?? 0}
                            onChange={score => updateCandidateScore(question.id, option.id, score)} />
                        </label>)}
                      </fieldset>)}

                    </div>
                  </div> },
                  { key: 'trial', label: '答案试算', children: <div className="ai-draft-scroll">
                    <div className="ai-draft-section-heading"><h3>用一组答案检查分类</h3><p>试算不会保存答案；切换 Tab 会保留当前选择。</p></div>
                    {rulesError && <Alert className="mb-4" type="error" showIcon title={rulesError} />}
                    {scoreQuestions.map(question => <Form.Item key={question.id} label={question.title}>
                      <Select className="w-full" aria-label={`候选试算 ${question.title}`} allowClear
                        mode={question.multiple ? 'multiple' : undefined}
                        value={trialAnswers[question.id] || undefined}
                        options={question.options.map(option => ({ value: option.id, label: option.value }))}
                        onChange={value => setTrialAnswers(answers => ({ ...answers, [question.id]: value ?? '' }))} />
                    </Form.Item>)}
                    {!trialComplete && <p className="text-xs text-slate-600">选择完整答案后显示结果。</p>}
                    {trialResult && <div aria-live="polite" className="rounded border border-slate-200 p-3">
                      <p className="text-sm font-medium">{trialResult.score} 分 · {trialResult.title}</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{trialResult.description}</p>
                    </div>}
                  </div> },
                ]} />
            </section> : <div className="ai-draft-empty"><Empty description="本次未生成有效结果分类，可仅应用问卷。" /></div> },
        ]} />
    </Modal>
  </>;
});
