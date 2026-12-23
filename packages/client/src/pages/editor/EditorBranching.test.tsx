import { App } from 'antd';
import type { ReactNode } from 'react';
import { runInAction } from 'mobx';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { QuestionnaireContent, TComponentPropsUnion } from '@lowcode/share';
import { currentDraft, editorComponents, editorPage, resetEditor } from '../../store/editorSession';
import { useStoreComponents } from '../../hooks';
import EditorCanvas from './EditorCanvas';

vi.mock('../../hooks', async importOriginal => {
  const hooks = await importOriginal<typeof import('../../hooks')>();
  return { ...hooks, useComponentKeyPress: vi.fn() };
});
vi.mock('../../components/dragSortable/SortableContainer', () => ({
  default: ({ children, items, onDragEnd }: { children: ReactNode; items: string[]; onDragEnd: (oldIndex: number, newIndex: number) => void }) =>
    <div><button onClick={() => onDragEnd(0, items.length - 1)}>拖动到线末尾</button>{children}</div>,
}));
vi.mock('../../components/dragSortable/SortableItem', () => ({ default: ({ children }: { children: ReactNode }) => <div>{children}</div> }));
vi.mock('./componentTool/ComponentToolbar', () => ({ ComponentToolbar: () => null }));
vi.mock('./componentRenderer', () => ({ generateComponent: (component: TComponentPropsUnion) => <p>{String((component.props as { title?: string }).title)}</p> }));

beforeAll(() => {
  const getComputedStyle = window.getComputedStyle.bind(window);
  vi.spyOn(window, 'getComputedStyle').mockImplementation(element => getComputedStyle(element));
  vi.stubGlobal('ResizeObserver', class { observe = vi.fn(); unobserve = vi.fn(); disconnect = vi.fn(); });
  Object.defineProperty(window, 'matchMedia', { writable: true, value: (query: string) => ({ matches: false, media: query,
    onchange: null, addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn() }) });
});
const draft = (): QuestionnaireContent => ({ page_name: '分支问卷', desc: '', tdk: '', components: [
  { id: 'main-a', type: 'input', options: { title: '主线题一' } },
  { id: 'main-b', type: 'input', options: { title: '主线题二' } },
] });
beforeEach(() => resetEditor(11, draft()));
afterEach(() => cleanup());

function ComponentActions() {
  const actions = useStoreComponents();
  return <><button onClick={() => actions.push('input')}>增加输入题</button>
    <button onClick={actions.moveUpComponent}>上移当前题</button>
    <button onClick={actions.moveDownComponent}>下移当前题</button>
    <button onClick={actions.removeCurrentComponent}>删除当前题</button></>;
}
function renderEditor() { return render(<App><EditorCanvas store={editorComponents} /><ComponentActions /></App>); }
function choose(select: HTMLElement, text: string) {
  fireEvent.mouseDown(select);
  fireEvent.click(screen.getByText(text, { selector: '.ant-select-item-option-content' }));
}

describe('LC-011 editor answer lines', () => {
  it('keeps legacy main questions implicit, creates and renames a branch, and persists line identity', async () => {
    renderEditor();
    expect(screen.getByRole('combobox', { name: '答题线' }).closest('.ant-select')?.textContent).toContain('主线');
    expect(screen.queryByRole('button', { name: '支线操作' })).toBeNull();
    expect(screen.queryByRole('combobox', { name: '主线答完后的去向' })).toBeNull();
    expect(currentDraft().branching).toBeUndefined();
    expect(screen.getByText('主线题一')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '新建支线' }));
    expect(screen.queryByText('主线题一')).toBeNull();
    expect(screen.getByRole('combobox', { name: '答题线' }).closest('.ant-select')?.textContent).toContain('支线1');
    expect(screen.getByRole('note', { name: '支线1结尾去向' }).textContent)
      .toContain('本线答完后 → 尚无选项跳入本线');
    fireEvent.click(screen.getByRole('button', { name: '增加输入题' }));
    const branchId = editorPage.activeLineId;
    const addedId = editorComponents.currentCompConfig!;
    expect(currentDraft().components.find(component => component.id === addedId)?.options.lineId).toBe(branchId);
    expect(currentDraft().components[0].options.lineId).toBeUndefined();
    fireEvent.click(screen.getByRole('button', { name: '支线操作' }));
    fireEvent.click(screen.getByRole('menuitem', { name: '重命名支线' }));
    fireEvent.change(screen.getByRole('textbox', { name: '支线名称' }), { target: { value: '补充资料' } });
    fireEvent.click(screen.getByRole('button', { name: '保存支线名称' }));
    await waitFor(() => expect(screen.getByRole('combobox', { name: '答题线' }).closest('.ant-select')?.textContent).toContain('补充资料'));
    const saved = currentDraft();
    act(() => resetEditor(11, saved));
    expect(editorPage.activeLineId).toBe(saved.branching!.lines[0].id);
    choose(screen.getByRole('combobox', { name: '答题线' }), '补充资料');
    expect(editorPage.activeLineId).toBe(branchId);
    expect(screen.getByText('请输入标题...:')).toBeTruthy();
    choose(screen.getByRole('combobox', { name: '答题线' }), '主线');
    expect(editorComponents.currentCompConfig).toBeNull();
  });

  it('supports keyboard selection in the answer line dropdown', async () => {
    const content = draft();
    content.branching = { lines: [{ id: 'main', name: '主线', onFinish: 'return' }, { id: 'branch', name: '支线', onFinish: 'return' }] };
    resetEditor(11, content);
    renderEditor();
    const lineSelect = screen.getByRole('combobox', { name: '答题线' });
    fireEvent.keyDown(lineSelect, { key: 'ArrowDown', keyCode: 40, which: 40 });
    fireEvent.keyDown(lineSelect, { key: 'ArrowDown', keyCode: 40, which: 40 });
    fireEvent.keyDown(lineSelect, { key: 'Enter', keyCode: 13, which: 13 });
    await waitFor(() => expect(editorPage.activeLineId).toBe('branch'));
  });

  it('confines drag and toolbar movement to the selected line and keeps deletion selection within it', () => {
    const content = draft();
    content.branching = { lines: [{ id: 'main', name: '主线', onFinish: 'return' }, { id: 'branch', name: '支线', onFinish: 'return' }] };
    content.components.splice(1, 0, { id: 'branch-a', type: 'input', options: { title: '支线题一', lineId: 'branch' } });
    content.components.push({ id: 'branch-b', type: 'input', options: { title: '支线题二', lineId: 'branch' } });
    resetEditor(11, content);
    renderEditor();
    fireEvent.click(screen.getByRole('button', { name: '拖动到线末尾' }));
    expect(editorComponents.sortableCompConfig).toEqual(['main-b', 'branch-a', 'main-a', 'branch-b']);
    choose(screen.getByRole('combobox', { name: '答题线' }), '支线');
    fireEvent.click(screen.getByText('支线题二'));
    fireEvent.click(screen.getByRole('button', { name: '上移当前题' }));
    expect(editorComponents.sortableCompConfig).toEqual(['main-b', 'branch-b', 'main-a', 'branch-a']);
    fireEvent.click(screen.getByRole('button', { name: '下移当前题' }));
    expect(editorComponents.sortableCompConfig).toEqual(['main-b', 'branch-a', 'main-a', 'branch-b']);
    fireEvent.click(screen.getByRole('button', { name: '删除当前题' }));
    expect(editorComponents.sortableCompConfig).toEqual(['main-b', 'branch-a', 'main-a']);
    expect(editorComponents.currentCompConfig).toBe('branch-a');
  });

  it('clears score and option references when deleting a question, preserving remaining rule conditions', () => {
    const content = draft();
    content.branching = { lines: [{ id: 'main', name: '主线', onFinish: 'return' }, { id: 'branch', name: '支线', onFinish: 'return' }] };
    content.components[0] = { id: 'main-a', type: 'radio', options: { title: '主线选择', options: [{ id: 'main-choice', value: '主线选项' }] } };
    content.components.push({ id: 'branch-choice', type: 'radio', options: {
      title: '支线选择', lineId: 'branch', options: [{ id: 'branch-option', value: '支线选项' }],
    } });
    content.resultConfig = {
      enabled: false,
      optionScores: [
        { componentId: 'main-a', optionId: 'main-choice', score: 2 },
        { componentId: 'branch-choice', optionId: 'branch-option', score: 5 },
      ],
      rules: [
        { title: '已删除题', conditions: [{ kind: 'option', componentId: 'branch-choice', optionId: 'branch-option' }] },
        { title: '混合条件', conditions: [
          { kind: 'option', componentId: 'branch-choice', optionId: 'branch-option' },
          { kind: 'score', lineId: 'branch', min: 5, max: 10 },
        ] },
        { title: '保留条件', conditions: [{ kind: 'option', componentId: 'main-a', optionId: 'main-choice' }] },
      ],
      fallback: { title: '' },
    };
    resetEditor(11, content);
    renderEditor();
    choose(screen.getByRole('combobox', { name: '答题线' }), '支线');
    fireEvent.click(screen.getByText('支线选择'));
    fireEvent.click(screen.getByRole('button', { name: '删除当前题' }));

    expect(currentDraft().resultConfig?.optionScores).toEqual([
      { componentId: 'main-a', optionId: 'main-choice', score: 2 },
    ]);
    expect(currentDraft().resultConfig?.rules.map(rule => rule.conditions)).toEqual([
      [],
      [{ kind: 'score', lineId: 'branch', min: 5, max: 10 }],
      [{ kind: 'option', componentId: 'main-a', optionId: 'main-choice' }],
    ]);
  });

  it('refuses referenced branch deletion and confirms removal of its components once references are cleared', async () => {
    const content = draft();
    content.branching = { lines: [{ id: 'main', name: '主线', onFinish: 'return' }, { id: 'branch', name: '补充', onFinish: 'return' }] };
    content.components[0] = { id: 'main-a', type: 'radio', options: { title: '主线题一', options: [{ id: 'yes', value: '是', nextLine: 'branch' }] } };
    content.components.push({ id: 'branch-a', type: 'input', options: { title: '补充题', lineId: 'branch' } });
    content.resultConfig = {
      enabled: false,
      optionScores: [{ componentId: 'branch-a', optionId: 'removed-option', score: 2 }],
      rules: [
        { title: '分支题', conditions: [{ kind: 'option', componentId: 'branch-a', optionId: 'removed-option' }] },
        { title: '分支分数', conditions: [{ kind: 'score', lineId: 'branch', min: 0, max: 10 }] },
        { title: '全部题分数', conditions: [{ kind: 'score', lineId: 'all', min: 0, max: 10 }] },
      ],
      fallback: { title: '' },
    };
    resetEditor(11, content);
    renderEditor();
    choose(screen.getByRole('combobox', { name: '答题线' }), '补充');
    fireEvent.click(screen.getByRole('button', { name: '支线操作' }));
    fireEvent.click(screen.getByRole('menuitem', { name: '删除支线' }));
    expect(await screen.findByText('仍有选项跳转到此线，无法删除')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    act(() => runInAction(() => {
      (editorComponents.compConfigs['main-a'].props as { options: { nextLine?: string }[] }).options[0].nextLine = undefined;
    }));
    fireEvent.click(screen.getByRole('button', { name: '支线操作' }));
    fireEvent.click(screen.getByRole('menuitem', { name: '删除支线' }));
    expect(screen.getByText('将删除“补充”及其中 1 个组件，确定删除吗？')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '取消删除支线' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(editorComponents.compConfigs['branch-a']).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '支线操作' }));
    fireEvent.click(screen.getByRole('menuitem', { name: '删除支线' }));
    fireEvent.click(screen.getByRole('button', { name: '确认删除支线' }));
    await waitFor(() => expect(editorPage.activeLineId).toBe('main'));
    expect(editorComponents.compConfigs['branch-a']).toBeUndefined();
    expect(editorComponents.sortableCompConfig).toEqual(['main-a', 'main-b']);
    expect(editorPage.activeLineId).toBe('main');
    expect(editorComponents.currentCompConfig).toBeNull();
    expect(currentDraft().resultConfig?.optionScores).toEqual([]);
    expect(currentDraft().resultConfig?.rules.map(rule => rule.conditions)).toEqual([
      [], [], [{ kind: 'score', lineId: 'all', min: 0, max: 10 }],
    ]);
  });
});
