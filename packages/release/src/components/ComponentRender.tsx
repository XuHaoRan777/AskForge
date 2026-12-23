'use client';

import { useEffect, useRef, useState } from 'react';
import { Alert, Button, ConfigProvider, Progress } from 'antd';
import { getComponentByType, inputComponentTypes, QuestionnaireEndPage, QuestionnaireThemeFrame, QuestionnaireWelcomePage,
  calculateQuestionnairePath, groupQuestionnaireSteps, hasQuestionnaireValue, questionnaireValueField, resolveQuestionnaireLifecyclePages,
  type PublishedQuestionnaire } from '@lowcode/share';
import { isQuestionDataPosted, submitQuestionData } from '@/api/antdLowCodeSubmitApi';
import { getQuestionnaireVisitorId } from '../utils/visitorId';

export default function ComponentRender({ data }: { data: PublishedQuestionnaire }) {
  return <QuestionnaireForm key={data.id} data={data} />;
}

function QuestionnaireForm({ data }: { data: PublishedQuestionnaire }) {
  const allQuestions = data.components.filter(c => inputComponentTypes.includes(c.type));
  const lifecyclePages = resolveQuestionnaireLifecyclePages(data.theme);
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<Record<number, string | string[]>>(() => Object.fromEntries(allQuestions
    .map(c => [c.id, c.options[questionnaireValueField(c.type)!] ?? ''])));
  const [posted, setPosted] = useState(false);
  const [visitorId, setVisitorId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [started, setStarted] = useState(() => !lifecyclePages.welcomePage.enabled);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const progress = useRef<HTMLParagraphElement>(null);
  const [error, setError] = useState('');
  const path = calculateQuestionnairePath(data.components, data.branching ?? undefined, values);
  const byId = new Map(data.components.map(component => [component.id, component]));
  const pathComponents = path.componentIds.map(id => byId.get(Number(id))!);
  const questions = pathComponents.filter(component => inputComponentTypes.includes(component.type));
  const steps = groupQuestionnaireSteps(pathComponents);
  const stepwise = data.fillMode === 'step' && steps.length > 0;
  const currentStep = Math.min(step, Math.max(0, steps.length - 1));
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    let active = true;
    const id = getQuestionnaireVisitorId();
    setVisitorId(id);
    void isQuestionDataPosted(data.id, id)
      .then(value => { if (active) { setPosted(value); setChecking(false); } })
      .catch(failure => {
        if (active) {
          setError(failure instanceof Error ? failure.message : '暂时无法查询提交状态，请重新加载');
          setChecking(false);
        }
      });
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => { active = false; clearInterval(timer); };
  }, [data.id]);
  useEffect(() => { if (step > 0) progress.current?.focus(); }, [step]);
  const status = data.collection_status === 'stopped' ? 'stopped'
    : now === null ? data.collection_status
    : data.collection_status === 'unpublished' ? 'unpublished'
    : data.starts_at !== null && now < data.starts_at ? 'not_started'
    : data.ends_at !== null && now >= data.ends_at ? 'expired' : 'open';
  const reason = { stopped: '已停止收集', not_started: '尚未开始收集', expired: '已结束收集', unpublished: '问卷尚未发布', open: '' }[status];
  const locked = posted || busy || checking;
  function navigate(direction: -1 | 1) {
    if (locked || reason || submitting.current) return;
    if (direction === 1 && !hasQuestionnaireValue(values[questions[currentStep].id])) {
      setError('请将本题填写完整'); return;
    }
    setError('');
    setStep(Math.max(0, Math.min(currentStep + direction, steps.length - 1)));
  }
  async function submit() {
    if (locked || submitting.current || reason) return;
    const props = questions.map(c => ({ id: c.id, value: Array.isArray(values[c.id]) ? [...values[c.id]] : values[c.id] }));
    const invalid = props.findIndex(p => !hasQuestionnaireValue(p.value));
    if (invalid >= 0 || !path.resolved) {
      if (stepwise) setStep(invalid);
      setError('请将问卷填写完整'); return;
    }
    submitting.current = true;
    setBusy(true); setError('');
    try {
      if (!visitorId) throw new Error('访客身份尚未就绪，请重新加载问卷');
      await submitQuestionData({ page_id: data.id, props, visitorId });
      setPosted(true);
      setSubmitted(true);
    }
    catch (failure) { setError(failure instanceof Error ? failure.message : '提交失败，请重试'); }
    finally { submitting.current = false; setBusy(false); }
  }
  const visible = stepwise ? steps[currentStep] : pathComponents;
  const reloadButton = <div className="mt-4 flex justify-center">
    <Button disabled={busy} onClick={() => window.location.reload()}>重新加载问卷</Button>
  </div>;

  if (submitted && lifecyclePages.endPage.enabled) {
    return <QuestionnaireEndPage theme={data.theme} layout={lifecyclePages.endPage.layout}
      thankYouText={lifecyclePages.endPage.thankYouText} />;
  }

  if (submitted) {
    return <QuestionnaireThemeFrame theme={data.theme} title={data.page_name} description={data.desc}>
      <Alert type="success" title="提交成功，感谢您的参与" />
      {reloadButton}
    </QuestionnaireThemeFrame>;
  }

  if (reason) {
    return <QuestionnaireThemeFrame theme={data.theme} title={data.page_name} description={data.desc}>
      <Alert type="info" title={reason} description="可稍后重新加载查看收集状态。" />
      {error && <Alert className="mt-4" type="error" title={error} />}
      {reloadButton}
    </QuestionnaireThemeFrame>;
  }

  if (posted) {
    return <QuestionnaireThemeFrame theme={data.theme} title={data.page_name} description={data.desc}>
      <Alert type="success" title="您已提交过问卷，感谢您的参与" />
      {reloadButton}
    </QuestionnaireThemeFrame>;
  }

  if (lifecyclePages.welcomePage.enabled && !started) {
    return <>
      <QuestionnaireWelcomePage theme={data.theme} title={data.page_name} layout={lifecyclePages.welcomePage.layout}
        buttonText={lifecyclePages.welcomePage.buttonText} startDisabled={locked}
        onStart={() => { if (!locked) setStarted(true); }} />
      {error && <div className="mx-auto mt-4 w-full max-w-[576px] px-4">
        <Alert type="error" title={error} />
        {reloadButton}
      </div>}
    </>
  }

  return <QuestionnaireThemeFrame theme={data.theme} title={data.page_name} description={data.desc}>
    {stepwise && <div className="mb-4">
      <p ref={progress} tabIndex={-1} aria-live="polite" className="mb-2 tabular-nums">{data.branching ? `第 ${currentStep + 1} 题` : `第 ${currentStep + 1}/${steps.length} 题`}</p>
      {!data.branching && <Progress percent={Math.round((currentStep + 1) / steps.length * 100)} showInfo={false} aria-label="填写进度" strokeColor="var(--questionnaire-accent)" />}
    </div>}
    <ConfigProvider componentDisabled={locked}>
      <fieldset disabled={locked} className="m-0 min-w-0 border-0 p-0">
        {visible.map(comp => {
          const Component = getComponentByType(comp.type);
          const field = questionnaireValueField(comp.type);
          return <Component key={comp.id} {...comp.options} {...(field ? { [field]: values[comp.id], onUpdate: (value: string | string[]) => {
            setStep(currentStep); setValues(current => ({ ...current, [comp.id]: value }));
          } } : {})} />;
        })}
        {error && <Alert className="my-4" type="error" title={error} />}
        {questions.length > 0 && <div className="mt-6 flex flex-wrap justify-center gap-3">
          {stepwise && <Button disabled={locked || currentStep === 0} onClick={() => navigate(-1)}>上一题</Button>}
          {stepwise && (currentStep < steps.length - 1 || !path.resolved)
            ? <Button type="primary" disabled={locked} onClick={() => navigate(1)}>下一题</Button>
            : <Button type="primary" loading={busy} disabled={locked} onClick={() => void submit()}>提交问卷</Button>}
        </div>}
      </fieldset>
    </ConfigProvider>
    {reloadButton}
  </QuestionnaireThemeFrame>;
}
