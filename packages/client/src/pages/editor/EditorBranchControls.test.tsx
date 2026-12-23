import { App } from 'antd';
import type { ReactNode } from 'react';
import { runInAction } from 'mobx';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { questionnaireBranchingError, type QuestionnaireContent } from '@lowcode/share';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { currentDraft, editorComponents, editorPage, resetEditor } from '../../store/editorSession';
import EditorCanvas from './EditorCanvas';
import ComponentFields from './rightpanel/ComponentFields';
import { generateComponent } from './componentRenderer';
import Center from './header/Center';

const { save, publish } = vi.hoisted(() => ({ save: vi.fn(), publish: vi.fn() }));
vi.mock('../../api/questionnaires', () => ({ questionnaires: { save, publish } }));
vi.mock('./AiDraftButton', () => ({ default: () => null }));

vi.mock('../../hooks', async importOriginal => {
  const hooks = await importOriginal<typeof import('../../hooks')>();
  return { ...hooks, useComponentKeyPress: vi.fn() };
});
vi.mock('../../components/lowCodeComponents', async () => {
  const { default: RadioComponentProps } = await import('../../components/lowCodeComponents/lowCodeRadio/RadioComponentProps');
  const { default: SelectComponentProps } = await import('../../components/lowCodeComponents/lwoCodeSelect/SelectComponentProps');
  return { getComponentPropsByType: (type: string) => type === 'radio' ? RadioComponentProps : SelectComponentProps };
});
vi.mock('../../components/dragSortable/SortableContainer', () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
vi.mock('../../components/dragSortable/SortableItem', () => ({ default: ({ children }: { children: ReactNode }) => <div>{children}</div> }));
vi.mock('./componentTool/ComponentToolbar', () => ({ ComponentToolbar: () => null }));

beforeAll(() => {
  const getComputedStyle = window.getComputedStyle.bind(window);
  vi.spyOn(window, 'getComputedStyle').mockImplementation(element => getComputedStyle(element));
  vi.stubGlobal('ResizeObserver', class { observe = vi.fn(); unobserve = vi.fn(); disconnect = vi.fn(); });
  Object.defineProperty(window, 'matchMedia', { writable: true, value: (query: string) => ({ matches: false, media: query,
    onchange: null, addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn() }) });
});
const draft = (type: 'radio' | 'select' = 'radio'): QuestionnaireContent => ({ page_name: '跳转设置', desc: '', tdk: '',
  branching: { lines: [{ id: 'main', name: '主线', onFinish: 'return' }, { id: 'branch', name: '补充资料', onFinish: 'return' }] },
  components: [{ id: 'question', type, options: { title: '选择路径', multiple: false, options: [
    { id: 'yes', value: '继续填写' }, { id: 'no', value: '直接结束' },
  ] } }],
});
beforeEach(() => resetEditor(11, draft()));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

function options() { return currentDraft().components[0].options.options as { id: string; value: string; nextLine?: string }[]; }
function renderFields() {
  runInAction(() => { editorComponents.currentCompConfig = 'question'; });
  return render(<App><ComponentFields store={editorComponents} /></App>);
}
function choose(select: HTMLElement, text: string) {
  fireEvent.mouseDown(select);
  fireEvent.click(screen.getByText(text, { selector: '.ant-select-item-option-content' }));
}

describe('LC-011 editor branch controls', () => {
  it.each(['radio', 'select'] as const)('materializes the legacy main line only when a %s option first gets a jump', async type => {
    const content = draft(type);
    delete content.branching;
    resetEditor(11, content);
    renderFields();
    const jump = screen.getByRole('combobox', { name: '跳转' });
    choose(jump, '继续');
    expect(currentDraft().branching).toBeUndefined();
    choose(jump, '结束问卷');
    await waitFor(() => expect(currentDraft().branching).toEqual({ lines: [{ id: 'main', name: '主线', onFinish: 'return' }] }));
    const updated = currentDraft();
    expect(options()[0].nextLine).toBe('end');
    expect(updated.components[0].options.lineId).toBeUndefined();
    expect(questionnaireBranchingError(updated.branching, updated.components)).toBeUndefined();
  });

  it.each(['radio', 'select'] as const)('sets and clears each %s option jump without changing option identity or copy', async type => {
    resetEditor(11, draft(type));
    renderFields();
    const jump = screen.getByRole('combobox', { name: '跳转' });
    choose(jump, '补充资料');
    await waitFor(() => expect(options()[0]).toEqual({ id: 'yes', value: '继续填写', nextLine: 'branch' }));
    choose(jump, '结束问卷');
    await waitFor(() => expect(options()[0].nextLine).toBe('end'));
    choose(jump, '主线');
    await waitFor(() => expect(options()[0].nextLine).toBe('main'));
    choose(jump, '继续');
    await waitFor(() => expect(options()[0].nextLine).toBeUndefined());
    expect(options()[1]).toEqual({ id: 'no', value: '直接结束' });
  });

  it('removes deleted choice references from scores and rules while keeping the remaining conditions', () => {
    const content = draft('radio');
    content.resultConfig = {
      enabled: false,
      optionScores: [
        { componentId: 'question', optionId: 'yes', score: 3 },
        { componentId: 'question', optionId: 'no', score: 4 },
      ],
      rules: [
        { title: '仅引用首项', conditions: [{ kind: 'option', componentId: 'question', optionId: 'yes' }] },
        { title: '保留其他条件', conditions: [
          { kind: 'option', componentId: 'question', optionId: 'no' },
          { kind: 'score', lineId: 'main', min: 0, max: 10 },
        ] },
      ],
      fallback: { title: '' },
    };
    resetEditor(11, content);
    renderFields();
    fireEvent.click(screen.getByRole('button', { name: '删除选项 1' }));

    expect(options()).toEqual([{ id: 'no', value: '直接结束' }]);
    expect(currentDraft().resultConfig?.optionScores).toEqual([
      { componentId: 'question', optionId: 'no', score: 4 },
    ]);
    expect(currentDraft().resultConfig?.rules).toEqual([
      { title: '仅引用首项', conditions: [] },
      { title: '保留其他条件', conditions: [
        { kind: 'option', componentId: 'question', optionId: 'no' },
        { kind: 'score', lineId: 'main', min: 0, max: 10 },
      ] },
    ]);
  });

  it('removes every option jump on switching a select to multiple and keeps them cleared when switching back', async () => {
    const content = draft('select');
    content.components[0].options.options = [
      { id: 'yes', value: '继续填写', nextLine: 'branch' }, { id: 'no', value: '直接结束', nextLine: 'end' },
    ];
    resetEditor(11, content);
    renderFields();
    const multiple = screen.getByText('是否多选').closest('.ant-form-item') as HTMLElement;
    fireEvent.click(within(multiple).getByRole('radio', { name: '是' }));
    await waitFor(() => expect(options()).toEqual([{ id: 'yes', value: '继续填写' }, { id: 'no', value: '直接结束' }]));
    expect(screen.queryByRole('combobox', { name: '跳转' })).toBeNull();
    fireEvent.click(within(multiple).getByRole('radio', { name: '否' }));
    await waitFor(() => expect(screen.getByRole('combobox', { name: '跳转' })).toBeTruthy());
    expect(options().every(option => option.nextLine === undefined)).toBe(true);
  });

  it('describes a single return route and lets the branch switch to ending the questionnaire', async () => {
    const content = draft();
    content.components = [
      { id: 'source', type: 'radio', options: { title: '选择路径', options: [{ id: 'yes', value: '进入支线', nextLine: 'branch' }] } },
      { id: 'next', type: 'input', options: { title: '下一题' } },
      { id: 'branch-question', type: 'input', options: { title: '补充题', lineId: 'branch' } },
    ];
    resetEditor(11, content);
    render(<App><EditorCanvas store={editorComponents} /></App>);
    expect(screen.queryByRole('note')).toBeNull();
    expect(screen.queryByRole('button', { name: '支线操作' })).toBeNull();
    expect(screen.queryByRole('combobox', { name: '主线答完后的去向' })).toBeNull();

    choose(screen.getByRole('combobox', { name: '答题线' }), '补充资料');
    await waitFor(() => expect(editorPage.activeLineId).toBe('branch'));
    const note = screen.getByRole('note', { name: '补充资料结尾去向' });
    const finishSelect = screen.getByRole('combobox', { name: '补充资料答完后的去向' });
    const returnDestination = '回到主线，从「2. 下一题」之后继续';
    expect(note.textContent).toBe(`本线答完后 → ${returnDestination}`);
    expect(finishSelect.closest('.ant-select')?.textContent).toBe('答完后回到主线');
    choose(finishSelect, '结束问卷');
    await waitFor(() => expect(editorPage.branching?.lines[1].onFinish).toBe('end'));
    expect(note.textContent).toBe('本线答完后 → 结束问卷');
    choose(finishSelect, returnDestination);
    await waitFor(() => expect(editorPage.branching?.lines[1].onFinish).toBe('return'));
    expect(note.textContent).toBe(`本线答完后 → ${returnDestination}`);
    expect(currentDraft().branching?.lines[0].onFinish).toBe('return');
  });

  it('describes returning after the final question on the source line', async () => {
    const content = draft();
    content.components = [
      { id: 'source', type: 'radio', options: { title: '选择路径', options: [{ id: 'yes', value: '进入支线', nextLine: 'branch' }] } },
      { id: 'branch-question', type: 'input', options: { title: '补充题', lineId: 'branch' } },
    ];
    resetEditor(11, content);
    render(<App><EditorCanvas store={editorComponents} /></App>);
    choose(screen.getByRole('combobox', { name: '答题线' }), '补充资料');
    await waitFor(() => expect(editorPage.activeLineId).toBe('branch'));
    expect(screen.getByRole('note', { name: '补充资料结尾去向' }).textContent)
      .toBe('本线答完后 → 回到主线，答完');
  });

  it('uses a generic return location when multiple options enter the same branch', async () => {
    const content = draft();
    content.components = [
      { id: 'source', type: 'radio', options: { title: '选择路径', options: [
        { id: 'yes', value: '方式一', nextLine: 'branch' }, { id: 'also', value: '方式二', nextLine: 'branch' },
      ] } },
      { id: 'next', type: 'input', options: { title: '下一题' } },
      { id: 'branch-question', type: 'input', options: { title: '补充题', lineId: 'branch' } },
    ];
    resetEditor(11, content);
    render(<App><EditorCanvas store={editorComponents} /></App>);
    choose(screen.getByRole('combobox', { name: '答题线' }), '补充资料');
    await waitFor(() => expect(editorPage.activeLineId).toBe('branch'));
    expect(screen.getByRole('note', { name: '补充资料结尾去向' }).textContent)
      .toBe('本线答完后 → 回到跳入本线的位置之后继续');
  });

  it('adds canvas jump labels to rendering copies while preserving stored option text', () => {
    const content = draft();
    content.components[0].options.options = [
      { id: 'yes', value: '继续填写', nextLine: 'branch' }, { id: 'no', value: '直接结束', nextLine: 'end' },
    ];
    resetEditor(11, content);
    render(<App><EditorCanvas store={editorComponents} /></App>);
    expect(screen.getByText('继续填写 → 补充资料')).toBeTruthy();
    expect(screen.getByText('直接结束 → 结束')).toBeTruthy();
    expect(options().map(option => option.value)).toEqual(['继续填写', '直接结束']);
    const plain = { id: 'select', type: 'select' as const, props: { multiple: false, options: [
      { id: 'yes', value: '继续填写', nextLine: 'branch' },
    ] } };
    expect(generateComponent(plain).props.options[0].value).toBe('继续填写 → 补充资料');
    expect(plain.props.options[0].value).toBe('继续填写');
    expect(generateComponent({ ...plain, props: { ...plain.props, multiple: true } }).props.options[0].value).toBe('继续填写');
  });
});

function renderSaveActions() {
  return render(<App><MemoryRouter initialEntries={['/editor/11']}>
    <Routes><Route path="/editor/:id" element={<Center />} /><Route path="/release/:id" element={<p>已发布</p>} /></Routes>
  </MemoryRouter></App>);
}
const invalidDrafts: { reason: string; content: () => QuestionnaireContent; error: string }[] = [
  { reason: 'missing line reference', content: () => {
    const content = draft();
    content.components[0].options.options = [{ id: 'yes', value: '继续填写', nextLine: 'missing' }];
    return content;
  }, error: '选项引用的答题线不存在' },
  { reason: 'unsupported question type', content: () => {
    const content = draft('select');
    content.components[0].options.multiple = true;
    content.components[0].options.options = [{ id: 'yes', value: '继续填写', nextLine: 'branch' }];
    return content;
  }, error: '当前题型不能设置跳转' },
  { reason: 'missing main line', content: () => ({ ...draft(), branching: { lines: [] } }), error: '答题线配置格式无效' },
  { reason: 'empty line name', content: () => {
    const content = draft();
    content.branching!.lines[1].name = '';
    return content;
  }, error: '答题线配置格式无效' },
];

describe('LC-011 editor save validation', () => {
  it.each(invalidDrafts)('blocks save and publish for $reason while preserving the draft', async ({ content, error }) => {
    resetEditor(11, content());
    const original = currentDraft();
    renderSaveActions();
    fireEvent.click(screen.getByRole('button', { name: '保存草稿' }));
    await screen.findByText(error);
    fireEvent.click(screen.getByRole('button', { name: /发\s*布/ }));
    expect(save).not.toHaveBeenCalled();
    expect(publish).not.toHaveBeenCalled();
    expect(currentDraft()).toEqual(original);
  });

  it('saves a legacy draft and publishes a valid branching draft', async () => {
    const content = draft();
    delete content.branching;
    resetEditor(11, content);
    save.mockResolvedValue({ id: 11 });
    publish.mockResolvedValue({ id: 11 });
    const view = renderSaveActions();
    fireEvent.click(screen.getByRole('button', { name: '保存草稿' }));
    await waitFor(() => expect(save).toHaveBeenCalledWith(11, currentDraft()));
    expect(publish).not.toHaveBeenCalled();
    view.unmount();
    resetEditor(11, draft());
    renderSaveActions();
    fireEvent.click(screen.getByRole('button', { name: /发\s*布/ }));
    await waitFor(() => expect(publish).toHaveBeenCalledWith(11));
    expect(save).toHaveBeenLastCalledWith(11, currentDraft());
    expect(screen.getByText('已发布')).toBeTruthy();
  });
});
