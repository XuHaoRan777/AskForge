import { useEffect, useRef, useState } from 'react';
import { Alert, Button, Progress } from 'antd';
import { calculateQuestionnairePath, getComponentByType, groupQuestionnaireSteps, hasQuestionnaireValue, inputComponentTypes,
  questionnaireValueField, QuestionnaireEndPage, QuestionnaireThemeFrame, QuestionnaireWelcomePage,
  resolveQuestionnaireLifecyclePages, type QuestionnaireContent } from '@lowcode/share';

export default function DraftPreview({ content }: { content: QuestionnaireContent }) {
  const lifecycle = resolveQuestionnaireLifecyclePages(content.theme);
  const allQuestions = content.components.filter(component => inputComponentTypes.includes(component.type));
  const [page, setPage] = useState<'welcome' | 'fill' | 'end'>(() => lifecycle.welcomePage.enabled ? 'welcome' : 'fill');
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<Record<string, string | string[]>>(() => Object.fromEntries(allQuestions
    .map(component => [component.id, component.options[questionnaireValueField(component.type)!] ?? ''])));
  const [error, setError] = useState('');
  const path = calculateQuestionnairePath(content.components, content.branching, values);
  const byId = new Map(content.components.map(component => [component.id, component]));
  const pathComponents = path.componentIds.map(id => byId.get(String(id))!);
  const questions = pathComponents.filter(component => inputComponentTypes.includes(component.type));
  const steps = groupQuestionnaireSteps(pathComponents);
  const stepwise = content.fillMode === 'step' && steps.length > 0;
  const currentStep = Math.min(step, Math.max(0, steps.length - 1));
  const progress = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (step > 0) progress.current?.focus(); }, [step]);

  function advance() {
    if (!hasQuestionnaireValue(values[questions[currentStep].id])) { setError('请将本题填写完整'); return; }
    setError(''); setStep(Math.min(currentStep + 1, steps.length - 1));
  }
  function finish() {
    const invalid = questions.findIndex(question => !hasQuestionnaireValue(values[question.id]));
    if (invalid >= 0 || !path.resolved) {
      if (stepwise) setStep(invalid);
      setError('请将问卷填写完整'); return;
    }
    setError(''); setPage('end');
  }

  if (page === 'welcome') return <QuestionnaireWelcomePage theme={content.theme} title={content.page_name}
    layout={lifecycle.welcomePage.layout} buttonText={lifecycle.welcomePage.buttonText} onStart={() => setPage('fill')} />;
  if (page === 'end' && lifecycle.endPage.enabled) return <QuestionnaireEndPage theme={content.theme}
    layout={lifecycle.endPage.layout} thankYouText={lifecycle.endPage.thankYouText} />;
  return <QuestionnaireThemeFrame theme={content.theme} title={content.page_name} description={content.desc}>
    {page === 'end' ? <Alert type="success" title="提交成功，感谢您的参与" /> : <>
      {stepwise && <div className="mb-4">
        <p ref={progress} tabIndex={-1} aria-live="polite" className="mb-2 tabular-nums">{content.branching ? `第 ${currentStep + 1} 题` : `第 ${currentStep + 1}/${steps.length} 题`}</p>
        {!content.branching && <Progress percent={Math.round((currentStep + 1) / steps.length * 100)} showInfo={false} aria-label="填写进度" strokeColor="var(--questionnaire-accent)" />}
      </div>}
      {(stepwise ? steps[currentStep] : pathComponents).map(component => {
        const Component = getComponentByType(component.type);
        const field = questionnaireValueField(component.type);
        return <Component key={component.id} {...component.options}
          {...(field ? { [field]: values[component.id], onUpdate: (value: string | string[]) => {
            setStep(currentStep); setValues(current => ({ ...current, [component.id]: value }));
          } } : {})} />;
      })}
      {error && <Alert className="my-4" type="error" title={error} />}
      {questions.length > 0 && <div className="mt-4 flex flex-wrap gap-3">
        {stepwise && <Button disabled={currentStep === 0} onClick={() => { setError(''); setStep(currentStep - 1); }}>上一题</Button>}
        {stepwise && (currentStep < steps.length - 1 || !path.resolved) ? <Button type="primary" onClick={advance}>下一题</Button>
          : <Button type="primary" onClick={finish}>提交问卷</Button>}
      </div>}
    </>}
  </QuestionnaireThemeFrame>;
}
