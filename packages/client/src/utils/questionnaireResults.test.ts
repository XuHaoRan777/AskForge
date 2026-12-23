import { describe, expect, it } from 'vitest';
import {
  calculateQuestionnaireResult,
  migrateRangesToRules,
  questionnaireBranchingError,
  questionnaireResultError,
  questionnaireRuleCoverageWarnings,
  remapQuestionnaireResults,
} from '@lowcode/share';

const branching = { lines: [
  { id: 'main', name: '主线', onFinish: 'end' as const },
  { id: 'followup', name: '支线', onFinish: 'return' as const },
] };

const components = [
  { id: 'q1', type: 'radio' as const, options: { options: [
    { id: 'go', value: '进入支线', nextLine: 'followup' }, { id: 'stay', value: '留在主线' },
  ] } },
  { id: 'q2', type: 'radio' as const, options: { options: [{ id: 'yes', value: '是' }] } },
  { id: 'q3', type: 'radio' as const, options: { lineId: 'followup', options: [{ id: 'yes', value: '是' }] } },
];

const config = {
  enabled: true,
  optionScores: [
    { componentId: 'q1', optionId: 'go', score: 10 },
    { componentId: 'q2', optionId: 'yes', score: 5 },
    { componentId: 'q3', optionId: 'yes', score: 20 },
  ],
  rules: [{ title: '支线命中', description: '说明', conditions: [
    { kind: 'option' as const, componentId: 'q3', optionId: 'yes' },
    { kind: 'score' as const, lineId: 'followup', min: 20, max: 20 },
  ] }],
  fallback: { title: '默认', description: '兜底' },
};

describe('LC-012 shared result rules', () => {
  it('validates strict rule shapes, references, empty conditions, scores, and the rule limit', () => {
    expect(questionnaireResultError(config, components, branching)).toBeUndefined();
    const invalid = [
      { ...config, extra: true },
      { ...config, rules: [{ ...config.rules[0], title: ' ' }] },
      { ...config, rules: [{ ...config.rules[0], conditions: [] }] },
      { ...config, rules: [{ title: '坏条件', conditions: [{ kind: 'score', lineId: 'missing', min: 0, max: 1 }] }] },
      { ...config, rules: [{ title: '坏选项', conditions: [{ kind: 'option', componentId: 'q9', optionId: 'a' }] }] },
      { ...config, rules: [{ title: '坏范围', conditions: [{ kind: 'score', lineId: 'all', min: 1.5, max: 2 }] }] },
      { ...config, rules: Array.from({ length: 21 }, (_, i) => ({ title: `规则${i}`, conditions: [{ kind: 'score', lineId: 'all', min: i, max: i }] })) },
    ];
    for (const value of invalid) expect(questionnaireResultError(value, components, branching)).toBeTruthy();
    expect(questionnaireBranchingError({ lines: [{ id: 'all', name: '冲突线', onFinish: 'end' }] }, []))
      .toBe('答题线 ID 不能重复或使用 end/all');
  });

  it('matches the first rule only when every condition is satisfied on the current path', () => {
    const reached = calculateQuestionnaireResult(config, components, { q1: 'go', q2: 'yes', q3: 'yes' }, branching);
    expect(reached).toMatchObject({ score: 35, title: '支线命中', matchedRuleIndex: 0,
      conditionResults: [[true, true]], lineScores: { main: 15, followup: 20, all: 35 } });
    const skipped = calculateQuestionnaireResult(config, components, { q1: 'stay', q2: 'yes', q3: 'yes' }, branching);
    expect(skipped).toMatchObject({ score: 5, title: '默认', matchedRuleIndex: null,
      conditionResults: [[false, false]], lineScores: { main: 5, all: 5 } });
  });

  it('converts legacy ranges to ordered all-question score rules', () => {
    expect(migrateRangesToRules({ enabled: true, optionScores: config.optionScores,
      ranges: [{ min: 0, max: 9, title: '低分' }, { min: 10, max: 20, title: '高分', description: '继续' }],
      fallback: { title: '默认' } })).toEqual({ enabled: true, optionScores: config.optionScores,
      rules: [
        { title: '低分', conditions: [{ kind: 'score', lineId: 'all', min: 0, max: 9 }] },
        { title: '高分', description: '继续', conditions: [{ kind: 'score', lineId: 'all', min: 10, max: 20 }] },
      ], fallback: { title: '默认' } });
  });

  it('warns on fully covered score rules but allows overlapping ranges', () => {
    const covered = { ...config, rules: [
      { title: '总分前段', conditions: [{ kind: 'score' as const, lineId: 'all', min: 0, max: 10 }] },
      { title: '总分子段', conditions: [{ kind: 'score' as const, lineId: 'all', min: 5, max: 8 }] },
      { title: '选项前段', conditions: [
        { kind: 'option' as const, componentId: 'q1', optionId: 'go' },
        { kind: 'score' as const, lineId: 'all', min: 0, max: 10 },
      ] },
      { title: '选项子段', conditions: [
        { kind: 'option' as const, componentId: 'q1', optionId: 'go' },
        { kind: 'score' as const, lineId: 'all', min: 5, max: 7 },
      ] },
      { title: '不同选项', conditions: [
        { kind: 'option' as const, componentId: 'q1', optionId: 'stay' },
        { kind: 'score' as const, lineId: 'all', min: 5, max: 7 },
      ] },
    ] };
    expect(questionnaireResultError(covered, components, branching)).toBeUndefined();
    expect(questionnaireRuleCoverageWarnings(covered).map(warning => [warning.ruleIndex, warning.coveredByRuleIndex]))
      .toEqual([[1, 0], [3, 2]]);
  });

  it('remaps option-condition components and line-score references when copying or publishing', () => {
    expect(remapQuestionnaireResults(config, new Map([['q1', 'q1-copy'], ['q2', 'q2-copy'], ['q3', 'q3-copy']]),
      new Map([['followup', 'followup-copy']]))).toEqual({ ...config, optionScores: [
      { componentId: 'q1-copy', optionId: 'go', score: 10 },
      { componentId: 'q2-copy', optionId: 'yes', score: 5 },
      { componentId: 'q3-copy', optionId: 'yes', score: 20 },
    ], rules: [{ ...config.rules[0], conditions: [
      { kind: 'option', componentId: 'q3-copy', optionId: 'yes' },
      { kind: 'score', lineId: 'followup-copy', min: 20, max: 20 },
    ] }] });
  });
});
