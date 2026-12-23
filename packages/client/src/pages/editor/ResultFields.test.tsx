import { App } from 'antd';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { QuestionnaireContent } from '@lowcode/share';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { currentDraft, resetEditor } from '../../store/editorSession';
import ResultFields from './rightpanel/ResultFields';
import Center from './header/Center';

const { save, publish } = vi.hoisted(() => ({ save: vi.fn(), publish: vi.fn() }));
vi.mock('../../api/questionnaires', () => ({ questionnaires: { save, publish } }));
vi.mock('./AiDraftButton', () => ({ default: () => null }));

beforeAll(() => {
  const getComputedStyle = window.getComputedStyle.bind(window);
  vi.spyOn(window, 'getComputedStyle').mockImplementation(element => getComputedStyle(element));
  vi.stubGlobal('ResizeObserver', class { observe = vi.fn(); unobserve = vi.fn(); disconnect = vi.fn(); });
  Object.defineProperty(window, 'matchMedia', { writable: true, value: (query: string) => ({ matches: false, media: query,
    onchange: null, addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(),
    dispatchEvent: vi.fn() }) });
});

const draft = (): QuestionnaireContent => ({
  page_name: '分类问卷', desc: '', tdk: '',
  branching: { lines: [
    { id: 'main', name: '主线', onFinish: 'return' },
    { id: 'followup', name: '追加线', onFinish: 'return' },
  ] },
  components: [
    { id: 'route', type: 'radio', options: { title: '参加后续', options: [
      { id: 'yes', value: '继续', nextLine: 'followup' }, { id: 'no', value: '结束' },
    ] } },
    { id: 'followup-question', type: 'radio', options: { title: '追加题', lineId: 'followup', options: [
      { id: 'a', value: '选项 A' }, { id: 'b', value: '选项 B' },
    ] } },
  ],
  resultConfig: {
    enabled: true,
    optionScores: [
      { componentId: 'route', optionId: 'yes', score: 5 },
      { componentId: 'followup-question', optionId: 'a', score: 3 },
    ],
    rules: [{ title: '符合条件', conditions: [
      { kind: 'option', componentId: 'route', optionId: 'yes' },
      { kind: 'score', lineId: 'followup', min: 3, max: 3 },
    ] }],
    fallback: { title: '其他结果' },
  },
});

function choose(select: HTMLElement, text: string) {
  fireEvent.mouseDown(select);
  fireEvent.click(screen.getByText(text, { selector: '.ant-select-item-option-content' }));
}

function expand(name: string) {
  fireEvent.click(screen.getByText(name));
}

beforeEach(() => resetEditor(11, draft()));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('LC-012 result rule editor', () => {
  it('adds a rule with an editable empty condition and supports score conditions by line', async () => {
    render(<App><ResultFields /></App>);
    expand('结果规则');
    fireEvent.click(screen.getByText('添加结果规则').closest('button')!);

    expect(currentDraft().resultConfig?.rules).toHaveLength(2);
    expect(currentDraft().resultConfig?.rules[1].conditions).toEqual([
      { kind: 'option', componentId: '', optionId: '' },
    ]);
    expect(screen.getByText('规则引用的题目或选项不存在')).toBeTruthy();

    const kind = screen.getByRole('combobox', { name: '规则2条件1条件类型' });
    choose(kind, '分数条件');
    expect(currentDraft().resultConfig?.rules[1].conditions[0]).toEqual({
      kind: 'score', lineId: 'all', min: 0, max: 0,
    });
    choose(screen.getByRole('combobox', { name: '规则2条件1答题线' }), '追加线');
    expect(currentDraft().resultConfig?.rules[1].conditions[0]).toMatchObject({ kind: 'score', lineId: 'followup' });
  });

  it('shows the matched rule, condition results and per-line scores for a trial answer', async () => {
    render(<App><ResultFields /></App>);
    expand('答案试算');
    choose(screen.getByRole('combobox', { name: '试算 参加后续' }), '继续');
    choose(screen.getByRole('combobox', { name: '试算 追加题' }), '选项 A');

    await waitFor(() => expect(screen.getByText('追加线：3 分')).toBeTruthy());
    const details = screen.getByLabelText('试算明细');
    expect(details.textContent).toContain('命中结果：规则 1');
    expect(details.textContent).toContain('满足');
    expect(screen.getByText('符合条件')).toBeTruthy();
  });

  it('lists each incomplete rule condition when saving', async () => {
    const content = draft();
    content.resultConfig!.rules = [
      { title: '', conditions: [
        { kind: 'option', componentId: '', optionId: '' },
        { kind: 'option', componentId: '', optionId: '' },
      ] },
    ];
    resetEditor(11, content);
    render(<App><MemoryRouter initialEntries={['/editor/11']}><Routes>
      <Route path="/editor/:id" element={<Center />} />
    </Routes></MemoryRouter></App>);

    fireEvent.click(screen.getByRole('button', { name: '保存草稿' }));

    await waitFor(() => expect(screen.getByText('规则 1：结果标题必填')).toBeTruthy());
    expect(screen.getByText('规则 1 条件 1：规则引用的题目或选项不存在')).toBeTruthy();
    expect(screen.getByText('规则 1 条件 2：规则引用的题目或选项不存在')).toBeTruthy();
    expect(save).not.toHaveBeenCalled();
    expect(currentDraft()).toBeTruthy();
  });

  it('appends adjacent score ranges in ascending order without replacing existing rules', async () => {
    render(<App><ResultFields /></App>);
    expand('结果规则');
    fireEvent.click(screen.getByText('按分数分档').closest('button')!);
    choose(screen.getByRole('combobox', { name: '分数分档答题线' }), '追加线');
    fireEvent.change(screen.getByLabelText('分界点 1'), { target: { value: '40' } });
    fireEvent.click(screen.getByText('添加分界点').closest('button')!);
    fireEvent.change(screen.getByLabelText('分界点 2'), { target: { value: '20' } });
    fireEvent.click(screen.getByText('生成规则').closest('button')!);

    await waitFor(() => expect(currentDraft().resultConfig?.rules).toHaveLength(4));
    expect(currentDraft().resultConfig?.rules[0].title).toBe('符合条件');
    expect(currentDraft().resultConfig?.rules.slice(1).map(rule => rule.conditions[0])).toEqual([
      { kind: 'score', lineId: 'followup', min: 0, max: 19 },
      { kind: 'score', lineId: 'followup', min: 20, max: 39 },
      { kind: 'score', lineId: 'followup', min: 40, max: Number.MAX_SAFE_INTEGER },
    ]);
  });

  it('creates one editable option rule per single-choice answer and appends them', async () => {
    render(<App><ResultFields /></App>);
    expand('结果规则');
    fireEvent.click(screen.getByText('按某题分类').closest('button')!);
    choose(screen.getByRole('combobox', { name: '分类题目' }), '参加后续');
    fireEvent.change(screen.getByLabelText('选项1结果标题'), { target: { value: '适合继续' } });
    fireEvent.click(screen.getByText('生成规则').closest('button')!);

    await waitFor(() => expect(currentDraft().resultConfig?.rules).toHaveLength(3));
    expect(currentDraft().resultConfig?.rules[0].title).toBe('符合条件');
    expect(currentDraft().resultConfig?.rules.slice(1)).toEqual([
      { title: '适合继续', conditions: [{ kind: 'option', componentId: 'route', optionId: 'yes' }] },
      { title: '结束', conditions: [{ kind: 'option', componentId: 'route', optionId: 'no' }] },
    ]);
  });

  it('limits the score generator to all questions when branching is not configured', () => {
    const content = draft();
    delete content.branching;
    content.resultConfig!.rules = [];
    resetEditor(11, content);
    render(<App><ResultFields /></App>);
    expand('结果规则');
    fireEvent.click(screen.getByText('按分数分档').closest('button')!);
    fireEvent.mouseDown(screen.getByRole('combobox', { name: '分数分档答题线' }));

    expect(screen.getAllByText('全部题', { selector: '.ant-select-item-option-content' })).toHaveLength(1);
    expect(screen.queryByText('主线', { selector: '.ant-select-item-option-content' })).toBeNull();
  });

  it('rejects generated rules that would exceed the 20-rule limit', async () => {
    const content = draft();
    content.resultConfig!.rules = Array.from({ length: 19 }, (_, index) => ({
      title: `现有规则 ${index + 1}`,
      conditions: [{ kind: 'score' as const, lineId: 'all', min: index, max: index }],
    }));
    resetEditor(11, content);
    render(<App><ResultFields /></App>);
    expand('结果规则');
    fireEvent.click(screen.getByText('按分数分档').closest('button')!);
    fireEvent.change(screen.getByLabelText('分界点 1'), { target: { value: '10' } });
    fireEvent.click(screen.getByText('生成规则').closest('button')!);

    await waitFor(() => expect(currentDraft().resultConfig?.rules).toHaveLength(19));
    expect(screen.getByRole('dialog')).toBeTruthy();
  });
});
