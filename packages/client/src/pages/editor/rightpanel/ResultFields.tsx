import { useState, type ReactNode } from 'react';
import { observer } from 'mobx-react-lite';
import { Alert, App, Button, Collapse, Form, Input, InputNumber, Modal, Select, Space, Switch } from 'antd';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { DeleteOutlined, ExperimentOutlined, FlagOutlined, HolderOutlined, PartitionOutlined, PlusOutlined, SlidersOutlined } from '@ant-design/icons';
import { calculateQuestionnaireResult, questionnaireResultConditionError, questionnaireResultError,
  questionnaireRuleCoverageWarnings, QuestionnaireResultCard, QuestionnaireThemeFrame,
  type QuestionnaireResultCondition, type QuestionnaireResultConfig, type QuestionnaireResultRule } from '@lowcode/share';
import { currentDraft, editorPage } from '../../../store/editorSession';
import { useStorePage } from '../../../hooks';
import ResultRuleSortable from './ResultRuleSortable';

type Option = { id: string; value: string };

function sectionLabel(icon: ReactNode, title: string, meta: string) {
  return <span className="editor-result-section-label">
    <span className="editor-result-section-icon" aria-hidden="true">{icon}</span>
    <span className="editor-properties-heading">{title}</span>
    <span className="editor-result-section-meta">{meta}</span>
  </span>;
}

const emptyOptionCondition = (): QuestionnaireResultCondition => ({ kind: 'option', componentId: '', optionId: '' });

export default observer(function ResultFields() {
  const { updatePage } = useStorePage();
  const { message } = App.useApp();
  const draft = currentDraft();
  const config: QuestionnaireResultConfig = draft.resultConfig ?? {
    enabled: false, optionScores: [], rules: [], fallback: { title: '', description: '' },
  };
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [scoreModalOpen, setScoreModalOpen] = useState(false);
  const [scoreLineId, setScoreLineId] = useState('all');
  const [scoreBoundaries, setScoreBoundaries] = useState<(number | null)[]>([null]);
  const [optionModalOpen, setOptionModalOpen] = useState(false);
  const [optionQuestionId, setOptionQuestionId] = useState('');
  const [optionTitles, setOptionTitles] = useState<Record<string, string>>({});
  const choices = draft.components.filter(component => ['radio', 'checkbox', 'select'].includes(component.type));
  const singleChoiceQuestions = choices.filter(component => component.type === 'radio' ||
    (component.type === 'select' && component.options.multiple !== true));
  const error = questionnaireResultError(draft.resultConfig, draft.components, draft.branching);
  const warnings = questionnaireRuleCoverageWarnings(config);
  const ruleIds = config.rules.map((_, index) => `result-rule-${index}`);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function update(change: Partial<QuestionnaireResultConfig>) {
    updatePage({ resultConfig: { ...config, ...change } });
  }

  function updateRule(index: number, change: Partial<QuestionnaireResultRule>) {
    update({ rules: config.rules.map((rule, ruleIndex) => ruleIndex === index ? { ...rule, ...change } : rule) });
  }

  function updateCondition(ruleIndex: number, conditionIndex: number, condition: QuestionnaireResultCondition) {
    updateRule(ruleIndex, { conditions: config.rules[ruleIndex].conditions.map((item, index) => index === conditionIndex ? condition : item) });
  }

  function reorder(event: DragEndEvent) {
    if (!event.over || event.active.id === event.over.id) return;
    const oldIndex = ruleIds.indexOf(String(event.active.id));
    const newIndex = ruleIds.indexOf(String(event.over.id));
    if (oldIndex >= 0 && newIndex >= 0) update({ rules: arrayMove(config.rules, oldIndex, newIndex) });
  }

  function addRule() {
    if (config.rules.length >= 20) {
      message.error('结果规则不能超过 20 条');
      return;
    }
    update({ rules: [...config.rules, { title: '', description: '', conditions: [emptyOptionCondition()] }] });
  }

  function addCondition(ruleIndex: number) {
    updateRule(ruleIndex, { conditions: [...config.rules[ruleIndex].conditions, emptyOptionCondition()] });
  }

  function appendGeneratedRules(rules: QuestionnaireResultRule[]) {
    if (config.rules.length + rules.length > 20) {
      message.error('生成后结果规则会超过 20 条，请先删除部分规则');
      return false;
    }
    update({ rules: [...config.rules, ...rules] });
    setScoreModalOpen(false);
    setOptionModalOpen(false);
    message.success(`已追加 ${rules.length} 条结果规则`);
    return true;
  }

  function generateScoreRules() {
    const points = scoreBoundaries.filter((value): value is number => value !== null);
    if (!points.length || points.length !== scoreBoundaries.length ||
      points.some(value => !Number.isSafeInteger(value) || value <= 0)) {
      message.error('请填写大于 0 的整数分界点');
      return;
    }
    const sortedPoints = [...points].sort((left, right) => left - right);
    if (sortedPoints.some((value, index) => index > 0 && value === sortedPoints[index - 1])) {
      message.error('分界点不能重复');
      return;
    }
    const starts = [0, ...sortedPoints];
    const ranges = starts.map((min, index) => ({
      min,
      max: index === starts.length - 1 ? Number.MAX_SAFE_INTEGER : starts[index + 1] - 1,
    }));
    const rules = ranges.map((range, index): QuestionnaireResultRule => ({
      title: index === ranges.length - 1 ? `${range.min} 分以上` : `${range.min}～${range.max} 分`,
      conditions: [{ kind: 'score', lineId: scoreLineId, ...range }],
    }));
    appendGeneratedRules(rules);
  }

  function generateOptionRules() {
    if (!selectedOptionQuestion || selectedOptionQuestionOptions.length === 0) {
      message.error('请选择包含选项的单选题');
      return;
    }
    const rules = selectedOptionQuestionOptions.map(option => ({
      title: optionTitles[option.id]?.trim() ?? option.value,
      conditions: [{ kind: 'option' as const, componentId: optionQuestionId, optionId: option.id }],
    }));
    if (rules.some(rule => !rule.title)) {
      message.error('每条结果规则都需要填写标题');
      return;
    }
    appendGeneratedRules(rules);
  }

  function selectOptionQuestion(componentId: string) {
    const question = singleChoiceQuestions.find(component => String(component.id) === componentId);
    const options = (question?.options.options as Option[] | undefined) ?? [];
    setOptionQuestionId(componentId);
    setOptionTitles(Object.fromEntries(options.map(option => [option.id, option.value])));
  }

  const lineOptions = [
    { value: 'all', label: '全部题' },
    ...(draft.branching?.lines ?? [{ id: 'main', name: '主线' }]).map(line => ({ value: line.id, label: line.name })),
  ];
  const scoreGenerationLineOptions = draft.branching?.lines?.length ? lineOptions : [{ value: 'all', label: '全部题' }];
  const choicesById = new Map(choices.map(choice => [String(choice.id), choice]));
  const selectedOptionQuestion = singleChoiceQuestions.find(choice => String(choice.id) === optionQuestionId);
  const selectedOptionQuestionOptions = (selectedOptionQuestion?.options.options as Option[] | undefined) ?? [];
  const trialAnswers = Object.fromEntries(choices.map(choice => [String(choice.id), answers[String(choice.id)] ?? '']));
  const result = !error ? calculateQuestionnaireResult(config, draft.components, trialAnswers, draft.branching) : null;

  function conditionText(condition: QuestionnaireResultCondition) {
    if (condition.kind === 'option') {
      const choice = choicesById.get(condition.componentId);
      const option = (choice?.options.options as Option[] | undefined)?.find(item => item.id === condition.optionId);
      return `${choice?.options.title ?? '未知题目'} → ${option?.value ?? '未知选项'}`;
    }
    const line = lineOptions.find(item => item.value === condition.lineId)?.label ?? condition.lineId;
    return condition.max === Number.MAX_SAFE_INTEGER
      ? `${line}分数 ${condition.min} 以上`
      : `${line}分数 ${condition.min}～${condition.max}`;
  }

  return <Form layout="vertical" labelWrap className="editor-result-fields">
    <section className="editor-result-intro space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="editor-properties-heading">个性化结果卡</h3>
        <Switch aria-label="启用结果卡" checked={config.enabled} onChange={enabled => update({ enabled })} />
      </div>
      <p className="text-xs leading-5 text-slate-500">按选项计分，未配置为 0 分。关闭后使用原提交成功提示。</p>
      {error && <Alert className="mb-4" type="error" title={error} />}
    </section>
    <Collapse className="editor-result-sections" bordered={false} expandIconPlacement="end" items={[
      { key: 'scores', label: sectionLabel(<SlidersOutlined />, '选项分值', `${choices.length} 题`), children: <div className="space-y-3">
        {choices.length === 0 && <p className="text-xs leading-5 text-slate-500">请先添加单选、多选或下拉题。</p>}
        {choices.map(choice => <fieldset key={choice.id} className="min-w-0 rounded-lg border border-slate-200 bg-slate-50/50 p-3">
          <legend className="max-w-full px-1 text-sm font-medium wrap-anywhere">{choice.options.title}</legend>
          {(choice.options.options as Option[] | undefined ?? []).map((option, index) => <Form.Item key={option.id} label={option.value}
            className="editor-result-score" layout="horizontal" labelAlign="left" colon={false} labelCol={{ flex: 'auto' }} wrapperCol={{ flex: '88px' }}>
            <InputNumber style={{ width: '100%' }} aria-label={`${choice.options.title} 选项${index + 1}分值`} min={0} max={100} precision={0}
              value={config.optionScores.find(score => score.componentId === String(choice.id) && score.optionId === option.id)?.score ?? 0}
              onChange={score => update({ optionScores: [...config.optionScores.filter(item => !(item.componentId === String(choice.id) && item.optionId === option.id)),
                ...(score === null ? [] : [{ componentId: String(choice.id), optionId: option.id, score }])] })} />
          </Form.Item>)}
        </fieldset>)}
        {config.optionScores.map((score, index) => !choices.some(choice => String(choice.id) === score.componentId &&
          (choice.options.options as Option[] | undefined)?.some(option => option.id === score.optionId)) &&
          <div key={index} className="mb-3"><Alert type="error" title="已删除题目或选项的分值" />
            <Button onClick={() => update({ optionScores: config.optionScores.filter((_, scoreIndex) => scoreIndex !== index) })}>移除此失效分值</Button></div>)}
      </div> },
      { key: 'rules', label: sectionLabel(<SlidersOutlined />, '结果规则', `${config.rules.length} / 20 条`), children: <div className="space-y-3">
        <Space wrap className="editor-result-quick-actions">
          <Button icon={<PartitionOutlined />} onClick={() => {
            setScoreLineId('all');
            setScoreBoundaries([null]);
            setScoreModalOpen(true);
          }}>按分数分档</Button>
          <Button icon={<FlagOutlined />} onClick={() => {
            setOptionQuestionId('');
            setOptionTitles({});
            setOptionModalOpen(true);
          }}>按某题分类</Button>
        </Space>
        <Modal title="按分数分档" open={scoreModalOpen} onCancel={() => setScoreModalOpen(false)} footer={null} destroyOnHidden>
          <Form layout="vertical" className="editor-result-generation-form">
            <Form.Item label="计分答题线">
              <Select aria-label="分数分档答题线" value={scoreLineId} options={scoreGenerationLineOptions}
                onChange={setScoreLineId} />
            </Form.Item>
            <Form.Item label="分界点">
              <div className="editor-result-breakpoints">
                {scoreBoundaries.map((boundary, index) => <div className="editor-result-breakpoint-row" key={index}>
                  <InputNumber aria-label={`分界点 ${index + 1}`} min={1} precision={0} value={boundary}
                    onChange={value => setScoreBoundaries(points => points.map((point, pointIndex) => pointIndex === index ? value : point))} />
                  <Button type="text" danger aria-label={`移除分界点 ${index + 1}`} icon={<DeleteOutlined />}
                    disabled={scoreBoundaries.length === 1} onClick={() => setScoreBoundaries(points => points.filter((_, pointIndex) => pointIndex !== index))} />
                </div>)}
                <Button type="dashed" icon={<PlusOutlined />} onClick={() => setScoreBoundaries(points => [...points, null])}>添加分界点</Button>
              </div>
            </Form.Item>
            <div className="editor-result-generation-footer">
              <Button onClick={() => setScoreModalOpen(false)}>取消</Button>
              <Button type="primary" onClick={generateScoreRules}>生成规则</Button>
            </div>
          </Form>
        </Modal>
        <Modal title="按某题分类" open={optionModalOpen} onCancel={() => setOptionModalOpen(false)} footer={null} destroyOnHidden>
          <Form layout="vertical" className="editor-result-generation-form">
            <Form.Item label="单选题">
              <Select aria-label="分类题目" placeholder="选择一道单选题" value={optionQuestionId || undefined}
                options={singleChoiceQuestions.map(question => ({ value: String(question.id), label: question.options.title }))}
                onChange={selectOptionQuestion} />
            </Form.Item>
            {selectedOptionQuestionOptions.map((option, index) => <Form.Item key={option.id} label={option.value} required>
              <Input aria-label={`选项${index + 1}结果标题`} value={optionTitles[option.id] ?? option.value}
                onChange={event => setOptionTitles(titles => ({ ...titles, [option.id]: event.target.value }))} />
            </Form.Item>)}
            {selectedOptionQuestion && selectedOptionQuestionOptions.length === 0 &&
              <Alert className="mb-4" type="warning" showIcon title="这道题还没有选项" />}
            <div className="editor-result-generation-footer">
              <Button onClick={() => setOptionModalOpen(false)}>取消</Button>
              <Button type="primary" disabled={!selectedOptionQuestionOptions.length} onClick={generateOptionRules}>生成规则</Button>
            </div>
          </Form>
        </Modal>
        <DndContext collisionDetection={closestCenter} sensors={sensors} onDragEnd={reorder}>
          <SortableContext items={ruleIds} strategy={verticalListSortingStrategy}>
            {config.rules.map((rule, ruleIndex) => {
              const titleError = rule.title.trim() ? undefined : '请输入结果标题';
              const emptyRuleError = rule.conditions.length === 0 ? '结果规则至少需要一个条件' : undefined;
              const coverageWarning = warnings.find(warning => warning.ruleIndex === ruleIndex);
              return <ResultRuleSortable key={ruleIds[ruleIndex]} id={ruleIds[ruleIndex]}>{handleProps => <div>
                <div className="editor-result-rule-heading">
                  <button type="button" className="editor-result-drag-handle" aria-label={`拖动规则 ${ruleIndex + 1}`} title="拖动排序"
                    {...handleProps}><HolderOutlined aria-hidden="true" /></button>
                  <h4 className="editor-properties-heading">规则 {ruleIndex + 1}</h4>
                  <Button type="text" danger size="small" aria-label={`移除规则 ${ruleIndex + 1}`}
                    icon={<DeleteOutlined />} onClick={() => update({ rules: config.rules.filter((_, index) => index !== ruleIndex) })} />
                </div>
                {coverageWarning && <Alert className="mb-3" type="warning" showIcon title={coverageWarning.message} />}
                <Form.Item label="结果标题" required validateStatus={titleError ? 'error' : undefined} help={titleError}>
                  <Input aria-label={`规则${ruleIndex + 1}标题`} value={rule.title} onChange={event => updateRule(ruleIndex, { title: event.target.value })} />
                </Form.Item>
                <Form.Item label="结果说明">
                  <Input.TextArea aria-label={`规则${ruleIndex + 1}说明`} rows={2} value={rule.description ?? ''}
                    onChange={event => updateRule(ruleIndex, { description: event.target.value })} />
                </Form.Item>
                {emptyRuleError && <Alert className="mb-3" type="error" showIcon title={emptyRuleError} />}
                <div className="editor-result-conditions">
                  {rule.conditions.map((condition, conditionIndex) => {
                    const conditionError = questionnaireResultConditionError(condition, draft.components, draft.branching);
                    const selectedChoice = condition.kind === 'option' ? choicesById.get(condition.componentId) : undefined;
                    const conditionLabel = `规则${ruleIndex + 1}条件${conditionIndex + 1}`;
                    return <div className={`editor-result-condition${conditionError ? ' is-invalid' : ''}`} key={conditionIndex}>
                      <div className="editor-result-condition-fields">
                        <Form.Item label="条件类型" validateStatus={conditionError ? 'error' : undefined} help={conditionError}>
                          <Select aria-label={`${conditionLabel}条件类型`} value={condition.kind} options={[
                            { value: 'option', label: '选项条件' }, { value: 'score', label: '分数条件' },
                          ]} onChange={kind => updateCondition(ruleIndex, conditionIndex,
                            kind === 'option' ? emptyOptionCondition() : { kind: 'score', lineId: 'all', min: 0, max: 0 })} />
                        </Form.Item>
                        {condition.kind === 'option' ? <>
                          <Form.Item label="题目">
                            <Select aria-label={`${conditionLabel}题目`} allowClear placeholder="选择题目" value={condition.componentId || undefined}
                              options={choices.map(choice => ({ value: String(choice.id), label: choice.options.title }))}
                              onChange={componentId => updateCondition(ruleIndex, conditionIndex,
                                { ...condition, componentId: componentId ?? '', optionId: '' })} />
                          </Form.Item>
                          <Form.Item label="选项">
                            <Select aria-label={`${conditionLabel}选项`} allowClear placeholder="选择选项" value={condition.optionId || undefined}
                              options={(selectedChoice?.options.options as Option[] | undefined ?? []).map(option => ({ value: option.id, label: option.value }))}
                              onChange={optionId => updateCondition(ruleIndex, conditionIndex, { ...condition, optionId: optionId ?? '' })} />
                          </Form.Item>
                        </> : <>
                          <Form.Item label="答题线">
                            <Select aria-label={`${conditionLabel}答题线`} value={condition.lineId} options={lineOptions}
                              onChange={lineId => updateCondition(ruleIndex, conditionIndex, { ...condition, lineId })} />
                          </Form.Item>
                          <Form.Item label="最低分">
                            <InputNumber aria-label={`${conditionLabel}最低分`} min={0} precision={0} value={condition.min}
                              onChange={min => updateCondition(ruleIndex, conditionIndex, { ...condition, min: min ?? -1 })} />
                          </Form.Item>
                          <Form.Item label="最高分">
                            <InputNumber aria-label={`${conditionLabel}最高分`} min={0} precision={0} value={condition.max}
                              onChange={max => updateCondition(ruleIndex, conditionIndex, { ...condition, max: max ?? -1 })} />
                          </Form.Item>
                        </>}
                      </div>
                      <Button type="text" danger aria-label={`移除规则 ${ruleIndex + 1} 条件 ${conditionIndex + 1}`}
                        icon={<DeleteOutlined />} onClick={() => updateRule(ruleIndex,
                          { conditions: rule.conditions.filter((_, index) => index !== conditionIndex) })} />
                    </div>;
                  })}
                </div>
                <Button type="dashed" icon={<PlusOutlined />} onClick={() => addCondition(ruleIndex)}>添加条件</Button>
              </div>}</ResultRuleSortable>;
            })}
          </SortableContext>
        </DndContext>
        {config.rules.length >= 20 && <Alert type="warning" showIcon title="最多添加 20 条结果规则" />}
        <Button block type="dashed" icon={<PlusOutlined />} disabled={config.rules.length >= 20} onClick={addRule}>添加结果规则</Button>
      </div> },
      { key: 'fallback', label: sectionLabel(<FlagOutlined />, '默认结果', config.fallback.title.trim() ? '已设置' : '未设置'), children: <div className="space-y-3">
        <p className="text-xs leading-5 text-slate-500">未命中任何规则时展示。</p>
        <Form.Item label="默认结果标题" required={config.enabled}>
          <Input aria-label="默认结果标题" value={config.fallback.title}
            onChange={event => update({ fallback: { ...config.fallback, title: event.target.value } })} />
        </Form.Item>
        <Form.Item label="默认结果说明">
          <Input.TextArea rows={3} aria-label="默认结果说明" value={config.fallback.description ?? ''}
            onChange={event => update({ fallback: { ...config.fallback, description: event.target.value } })} />
        </Form.Item>
      </div> },
      { key: 'trial', label: sectionLabel(<ExperimentOutlined />, '答案试算', `${choices.length} 题`), children: <div className="space-y-3">
        <p className="text-xs leading-5 text-slate-500">只预览本次选择的结果，不保存答案、不提交答卷。</p>
        {choices.map(choice => <Form.Item key={choice.id} label={choice.options.title}>
          <Select className="w-full" aria-label={`试算 ${choice.options.title}`} allowClear
            mode={choice.type === 'checkbox' || choice.options.multiple === true ? 'multiple' : undefined}
            value={trialAnswers[String(choice.id)] || undefined}
            options={(choice.options.options as Option[] | undefined ?? []).map(option => ({ value: option.id, label: option.value }))}
            onChange={value => setAnswers(current => ({ ...current, [String(choice.id)]: value ?? '' }))} />
        </Form.Item>)}
        {result && <>
          <QuestionnaireThemeFrame theme={editorPage.theme} title="结果预览">
            <QuestionnaireResultCard title={draft.page_name} result={result} />
          </QuestionnaireThemeFrame>
          <div className="editor-result-trial-details" aria-label="试算明细">
            <p><strong>命中结果：</strong>{result.matchedRuleIndex === null ? '默认结果' : `规则 ${result.matchedRuleIndex + 1}`}</p>
            <p><strong>全部题分数：</strong>{result.score}</p>
            <ul aria-label="答题线分数">
              {Object.entries(result.lineScores).map(([lineId, score]) => <li key={lineId}>
                {(lineOptions.find(line => line.value === lineId)?.label ?? lineId)}：{score} 分
              </li>)}
            </ul>
            <div aria-label="规则条件结果">
              {config.rules.map((rule, ruleIndex) => <div key={ruleIndex} className="editor-result-trial-rule">
                <strong>{`规则 ${ruleIndex + 1}：${rule.title || '未命名'}`}</strong>
                <ul>{rule.conditions.map((condition, conditionIndex) => <li key={conditionIndex}>
                  <span aria-label={result.conditionResults[ruleIndex]?.[conditionIndex] ? '条件满足' : '条件未满足'}>
                    {result.conditionResults[ruleIndex]?.[conditionIndex] ? '满足' : '未满足'}
                  </span>
                  {' '}{conditionText(condition)}
                </li>)}</ul>
              </div>)}
            </div>
          </div>
        </>}
      </div> },
    ]} />
  </Form>;
});
