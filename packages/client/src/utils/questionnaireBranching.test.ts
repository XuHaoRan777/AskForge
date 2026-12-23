import { describe, expect, it } from 'vitest';
import {
  calculateQuestionnairePath,
  questionnaireBranchingError,
  remapQuestionnaireBranching,
} from '@lowcode/share';

const branching = {
  lines: [
    { id: 'main', name: '主线', onFinish: 'end' as const },
    { id: 'followup', name: '补充', onFinish: 'return' as const },
  ],
};

const components = [
  { id: 'q1', type: 'radio' as const, options: { options: [{ id: 'yes', value: '是', nextLine: 'followup' }] } },
  { id: 'q2', type: 'input' as const, options: {} },
  { id: 'q3', type: 'input' as const, options: { lineId: 'followup' } },
];

describe('LC-011 shared branching functions', () => {
  it('follows a selected branch, resumes its source line, and ends with a unique path', () => {
    const result = calculateQuestionnairePath(components, branching, { q1: 'yes', q2: 'done' });
    expect(result.componentIds).toEqual(['q1', 'q3', 'q2']);
    expect(result.resolved).toBe(true);
    expect(result.ended).toBe(true);
  });

  it('pauses at the first unanswered configured jump', () => {
    const result = calculateQuestionnairePath(components, branching, {});
    expect(result.componentIds).toEqual(['q1']);
    expect(result.resolved).toBe(false);
    expect(result.pendingComponentId).toBe('q1');
  });

  it('replays retained branch answers and hides them only when the current choice changes', () => {
    const result = calculateQuestionnairePath(components, branching, { q1: 'yes', q3: 'done', q2: 'done' });
    expect(result.componentIds).toEqual(['q1', 'q3', 'q2']);
    const withoutBranchAnswer = calculateQuestionnairePath(components, branching, { q1: 'other', q2: 'done', q3: 'done' });
    expect(withoutBranchAnswer.componentIds).toEqual(['q1', 'q2']);
  });

  it('resumes active source lines and skips only lines completed in the same replay', () => {
    const config = { lines: [
      { id: 'main', name: '主线', onFinish: 'return' as const },
      { id: 'a', name: '支线', onFinish: 'return' as const },
    ] };
    const items = [
      { id: 'm1', type: 'radio' as const, options: { options: [{ id: 'a', value: '支线', nextLine: 'a' }] } },
      { id: 'm2', type: 'radio' as const, options: { options: [{ id: 'a', value: '支线', nextLine: 'a' }] } },
      { id: 'a1', type: 'select' as const, options: { lineId: 'a', options: [{ id: 'main', value: '主线', nextLine: 'main' }] } },
      { id: 'a2', type: 'input' as const, options: { lineId: 'a' } },
    ];
    const result = calculateQuestionnairePath(items, config, { m1: 'a', a1: ['main'], m2: 'a', a2: 'done' });
    expect(result.componentIds).toEqual(['m1', 'a1', 'm2', 'a2']);
    expect(new Set(result.componentIds).size).toBe(4);
    expect(result.ended).toBe(true);
  });

  it('ends at an option or branch finish and returns from empty display lines', () => {
    const ending = { lines: branching.lines.map(line => ({ ...line, onFinish: 'end' as const })) };
    expect(calculateQuestionnairePath(components, ending, { q1: 'yes', q3: 'done' }).componentIds).toEqual(['q1', 'q3']);
    const early = [{ id: 'stop', type: 'radio' as const, options: { options: [{ id: 'end', value: '结束', nextLine: 'end' }] } }, ...components];
    expect(calculateQuestionnairePath(early, branching, { stop: 'end' }).componentIds).toEqual(['stop']);
    const display = [{ id: 'label', type: 'titleText' as const, options: { lineId: 'followup' } }];
    expect(calculateQuestionnairePath([...components.slice(0, 2), ...display], branching, { q1: 'yes' }).componentIds)
      .toEqual(['q1', 'label', 'q2']);
  });

  it('rejects invalid branch targets and disallowed option jumps', () => {
    expect(questionnaireBranchingError(branching, components)).toBeUndefined();
    expect(questionnaireBranchingError(branching, [
      { id: 'q1', type: 'radio', options: { options: [{ id: 'yes', value: '是', nextLine: 'missing' }] } },
    ])).toBe('选项引用的答题线不存在');
    expect(questionnaireBranchingError(branching, [
      { id: 'q1', type: 'checkbox', options: { options: [{ id: 'yes', value: '是', nextLine: 'followup' }] } },
    ])).toBe('当前题型不能设置跳转');
  });

  it('accepts legacy questionnaires without branching only when they contain no branch references', () => {
    const legacyComponents = [
      { id: 'q1', type: 'radio' as const, options: { options: [{ id: 'yes', value: '是' }] } },
      { id: 'q2', type: 'input' as const, options: {} },
    ];
    expect(questionnaireBranchingError(undefined, legacyComponents)).toBeUndefined();
    expect(questionnaireBranchingError(undefined, [
      { id: 'q1', type: 'radio', options: { lineId: 'main', options: [] } },
    ])).toBe('未配置答题线但存在分支引用');
    expect(questionnaireBranchingError(undefined, [
      { id: 'q1', type: 'radio', options: { options: [{ id: 'yes', value: '是', nextLine: 'end' }] } },
    ])).toBe('未配置答题线但存在分支引用');
  });

  it('remaps line references together and rejects incomplete mappings', () => {
    const remapped = remapQuestionnaireBranching(branching, components, new Map([
      ['main', 'main-copy'], ['followup', 'followup-copy'],
    ]));
    expect(remapped.branching?.lines[1].id).toBe('followup-copy');
    expect(remapped.components[0].options.options?.[0].nextLine).toBe('followup-copy');
    expect(remapped.components[2].options.lineId).toBe('followup-copy');
    expect(() => remapQuestionnaireBranching(branching, components, new Map())).toThrow('身份映射缺失');
  });
});
