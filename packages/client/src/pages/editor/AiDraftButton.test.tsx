import { App } from 'antd';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { QuestionnaireAiDraft, QuestionnaireContent, QuestionnaireResultConfig } from '@lowcode/share';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import AiDraftButton from './AiDraftButton';
import { authStore } from '../../hooks/useStoreAuth';
import { currentDraft, resetEditor } from '../../store/editorSession';

const api = vi.hoisted(() => ({ aiDraft: vi.fn() }));
vi.mock('../../api/questionnaires', () => ({ questionnaires: api }));
vi.mock('./componentRenderer', () => ({
  generateComponent: (component: { id: string; props: { title?: string } }) => <div key={component.id} data-testid="candidate-component">{component.props.title}</div>,
}));

const oldContent: QuestionnaireContent = {
  page_name: '当前标题', desc: '当前描述', tdk: '当前关键词',
  theme: { preset: 'ocean', welcomeText: '保留欢迎语' }, fillMode: 'step',
  resultConfig: { enabled: false, optionScores: [], rules: [], fallback: { title: '默认', description: '' } },
  components: [{ id: 'existing-question', type: 'input', options: { id: 'existing-question', title: '当前题目', text: '' } }],
};

const generated: QuestionnaireAiDraft = {
  page_name: '生成标题', desc: '生成描述', tdk: '生成关键词',
  components: [{ id: 'generated-question', type: 'input', options: { id: 'generated-question', title: '候选题目', text: '' } }],
};

const generatedWithPageCopy: QuestionnaireAiDraft = {
  ...generated,
  pageCopy: { welcomeText: '欢迎加入测试', welcomeButtonText: '开始填写', thankYouText: '感谢反馈' },
};

const generatedSelectable: QuestionnaireAiDraft = {
  ...generated,
  components: [{ id: 'score-question', type: 'checkbox', options: { id: 'score-question', title: '满意度', defaultChecked: [],
    options: [{ id: 'score-yes', value: '满意' }, { id: 'score-no', value: '不满意' }] } }],
};

const generatedResultConfig: QuestionnaireResultConfig = {
  enabled: true, optionScores: [{ componentId: 'score-question', optionId: 'score-yes', score: 4 }],
  rules: [
    { title: '待改善', description: '需要改善', conditions: [{ kind: 'score', lineId: 'all', min: 0, max: 0 }] },
    { title: '良好', description: '符合预期', conditions: [{ kind: 'score', lineId: 'all', min: 4, max: 4 }] },
  ],
  fallback: { title: '其他', description: '其他情况' },
};

const generatedWithResults: QuestionnaireAiDraft = { ...generatedSelectable, resultConfig: generatedResultConfig };

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(resolvePromise => { resolve = resolvePromise; });
  return { promise, resolve };
}

function renderButton(id = 40) {
  return render(<App><AiDraftButton id={id} /></App>);
}

async function requestDraft(withResults = false) {
  fireEvent.click(screen.getByRole('button', { name: 'AI 生成草稿' }));
  fireEvent.change(screen.getByLabelText('问卷需求'), { target: { value: '一份体验问卷' } });
  if (withResults) fireEvent.click(screen.getByRole('checkbox', { name: '生成结果分类' }));
  fireEvent.click(screen.getByRole('button', { name: '生成候选草稿' }));
  await waitFor(() => expect(api.aiDraft).toHaveBeenCalledTimes(1));
}

function chooseLastTrialOption() {
  const trial = screen.getByLabelText('候选试算 满意度');
  fireEvent.mouseDown(trial);
  fireEvent.keyDown(trial, { key: 'ArrowUp', keyCode: 38 });
  fireEvent.keyDown(trial, { key: 'Enter', keyCode: 13 });
  fireEvent.keyDown(trial, { key: 'Escape', keyCode: 27 });
}

beforeAll(() => {
  const getComputedStyle = window.getComputedStyle.bind(window);
  vi.spyOn(window, 'getComputedStyle').mockImplementation(element => getComputedStyle(element));
  vi.stubGlobal('ResizeObserver', class {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  });
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({ matches: false, media: query, onchange: null,
      addListener: () => undefined, removeListener: () => undefined,
      addEventListener: () => undefined, removeEventListener: () => undefined, dispatchEvent: () => false }),
  });
});

beforeEach(() => {
  api.aiDraft.mockReset();
  authStore.token = 'Bearer lc013-test';
  resetEditor(40, oldContent);
});
afterEach(() => cleanup());

describe('AI 合并草稿候选与编辑会话', () => {
  it('只预览候选；重复点击、再取消都不会改变当前编辑内容', async () => {
    const pending = deferred<QuestionnaireAiDraft>();
    api.aiDraft.mockReturnValueOnce(pending.promise);
    const before = JSON.stringify(currentDraft());
    renderButton();
    await requestDraft();
    fireEvent.click(screen.getByRole('button', { name: /生成候选草稿/ }));
    expect(api.aiDraft).toHaveBeenCalledTimes(1);

    await act(async () => { pending.resolve(generated); await pending.promise; });
    expect(await screen.findByRole('region', { name: 'AI 候选预览' })).toBeTruthy();
    expect(screen.getByTestId('candidate-component').textContent).toBe('候选题目');
    expect(JSON.stringify(currentDraft())).toBe(before);

    fireEvent.click(screen.getByRole('button', { name: /^取\s*消$/ }));
    expect(JSON.stringify(currentDraft())).toBe(before);
  });

  it('生成失败时显示原地错误并保留当前内容', async () => {
    api.aiDraft.mockRejectedValueOnce({ response: { data: { msg: 'AI 草稿功能尚未配置' } } });
    const before = JSON.stringify(currentDraft());
    renderButton();
    await requestDraft();
    expect(await screen.findByText('AI 草稿功能尚未配置')).toBeTruthy();
    expect(JSON.stringify(currentDraft())).toBe(before);
  });

  it('确认应用后替换候选字段与题目，保留主题和填写模式并清空结果规则', async () => {
    api.aiDraft.mockResolvedValueOnce(generatedWithResults);
    renderButton();
    await requestDraft(true);
    await screen.findByRole('region', { name: 'AI 候选预览' });
    expect(screen.queryByText('生成描述')).toBeNull();
    expect(screen.getByText(/将替换当前标题、TDK 和全部题目/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '仅应用问卷' }));

    await waitFor(() => expect(currentDraft().page_name).toBe('生成标题'));
    const applied = currentDraft();
    expect(applied).toMatchObject({ page_name: '生成标题', desc: '当前描述', tdk: '生成关键词',
      theme: oldContent.theme, fillMode: 'step', components: generatedSelectable.components });
    expect(applied.resultConfig).toBeUndefined();
  });

  it('把选择的页面文案应用到既有主题，启用页面并保留布局和品牌素材', async () => {
    const themed: QuestionnaireContent = { ...oldContent, theme: { preset: 'ocean', logoUrl: 'https://example.com/logo.png',
      coverUrl: 'https://example.com/cover.png', welcomeText: '旧欢迎语',
      welcomePage: { enabled: false, layout: 'cover', buttonText: '旧按钮' },
      endPage: { enabled: false, layout: 'card', thankYouText: '旧感谢语' } } };
    resetEditor(40, themed);
    api.aiDraft.mockResolvedValueOnce({ ...generatedWithPageCopy,
      pageCopy: { welcomeText: '欢迎加入测试', welcomeButtonText: '开始填写' } });
    renderButton();
    await requestDraft();
    await screen.findByRole('region', { name: 'AI 候选预览' });
    fireEvent.click(screen.getByRole('tab', { name: '欢迎页' }));
    expect(await screen.findByRole('region', { name: '生成页面预览' })).toBeTruthy();
    expect(screen.getByText('欢迎加入测试')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '仅应用问卷' }));

    await waitFor(() => expect(currentDraft().theme?.welcomeText).toBe('欢迎加入测试'));
    expect(currentDraft().theme).toMatchObject({ preset: 'ocean', logoUrl: 'https://example.com/logo.png',
      coverUrl: 'https://example.com/cover.png', welcomePage: { enabled: true, layout: 'cover', buttonText: '开始填写' },
      endPage: { enabled: false, layout: 'card', thankYouText: '旧感谢语' } });
  });

  it('所有生成选项合并为一次请求，收到结果规则后才显示联合应用按钮', async () => {
    const pending = deferred<QuestionnaireAiDraft>();
    api.aiDraft.mockReturnValueOnce(pending.promise);
    renderButton();
    fireEvent.click(screen.getByRole('button', { name: 'AI 生成草稿' }));
    expect(screen.queryByRole('button', { name: '应用问卷与结果' })).toBeNull();
    expect(screen.queryByRole('button', { name: /重试结果|取消结果/ })).toBeNull();
    fireEvent.change(screen.getByLabelText('问卷需求'), { target: { value: '一份体验问卷，按满意度分层' } });
    for (const label of ['增强非填写组件排版', '生成欢迎页文案', '生成结束页文案', '生成结果分类']) {
      fireEvent.click(screen.getByRole('checkbox', { name: label }));
    }
    fireEvent.click(screen.getByRole('button', { name: '生成候选草稿' }));
    await waitFor(() => expect(api.aiDraft).toHaveBeenCalledTimes(1));
    expect(api.aiDraft).toHaveBeenCalledWith(40, { prompt: '一份体验问卷，按满意度分层', questionCount: 5, enhanceLayout: true,
      generateWelcomePage: true, generateEndPage: true, generateResults: true, resultCount: 3 }, expect.any(AbortSignal));
    expect(screen.getByText('正在生成问卷与结果分类，请稍候…')).toBeTruthy();
    expect(screen.getByRole('button', { name: '仅应用问卷' }).hasAttribute('disabled')).toBe(true);

    await act(async () => { pending.resolve(generatedWithResults); await pending.promise; });
    expect(await screen.findByText('问卷与结果分类已生成，共 3 类（包含默认结果）')).toBeTruthy();
    expect(screen.getByRole('button', { name: '应用问卷与结果' }).hasAttribute('disabled')).toBe(false);
    expect(api.aiDraft).toHaveBeenCalledTimes(1);
  });

  it('请求结果但响应无有效规则时保留题目，仅允许应用问卷', async () => {
    api.aiDraft.mockResolvedValueOnce(generatedSelectable);
    renderButton();
    await requestDraft(true);
    expect(await screen.findByText('问卷候选已完成，本次未生成有效结果分类，可仅应用问卷。')).toBeTruthy();
    expect(screen.getByRole('region', { name: 'AI 候选预览' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: '应用问卷与结果' })).toBeNull();
    expect(screen.queryByRole('button', { name: /重试结果/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '仅应用问卷' }));
    await waitFor(() => expect(currentDraft().components).toEqual(generatedSelectable.components));
  });

  it('限制结果分类总数为 2～10 类', () => {
    renderButton();
    fireEvent.click(screen.getByRole('button', { name: 'AI 生成草稿' }));
    fireEvent.click(screen.getByRole('checkbox', { name: '生成结果分类' }));
    const count = screen.getByLabelText('结果总数量');
    expect(count.getAttribute('aria-valuemin')).toBe('2');
    expect(count.getAttribute('aria-valuemax')).toBe('10');
  });

  it('编辑新规则并试算完整答案；规则无效时禁用应用，修正后应用编辑值', async () => {
    api.aiDraft.mockResolvedValueOnce(generatedWithResults);
    renderButton();
    await requestDraft(true);
    await screen.findByRole('region', { name: 'AI 候选预览' });
    fireEvent.click(screen.getByRole('tab', { name: '结果分类' }));
    expect(await screen.findByRole('region', { name: '结果规则与试算' })).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: '答案试算' }));
    chooseLastTrialOption();
    expect(await screen.findByText('0 分 · 待改善')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: '结果规则' }));
    fireEvent.change(screen.getByLabelText('候选规则1标题'), { target: { value: '' } });
    expect(screen.getByRole('button', { name: '应用问卷与结果' }).hasAttribute('disabled')).toBe(true);
    fireEvent.change(screen.getByLabelText('候选规则1标题'), { target: { value: '新的分档标题' } });
    fireEvent.change(screen.getByLabelText('候选规则1条件1最小分'), { target: { value: '1' } });
    expect(screen.getByRole('button', { name: '应用问卷与结果' }).hasAttribute('disabled')).toBe(true);
    fireEvent.change(screen.getByLabelText('候选规则1条件1最小分'), { target: { value: '0' } });
    expect(screen.getByRole('button', { name: '应用问卷与结果' }).hasAttribute('disabled')).toBe(false);
    fireEvent.click(screen.getByRole('tab', { name: '答案试算' }));
    expect(screen.getByText('0 分 · 新的分档标题')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '应用问卷与结果' }));

    await waitFor(() => expect(currentDraft().resultConfig?.rules[0].title).toBe('新的分档标题'));
    expect(currentDraft().resultConfig?.optionScores).toEqual(generatedResultConfig.optionScores);
  }, 15_000);

  it.each(['option', 'mixed'] as const)('保留 %s 条件规则的编辑与试算', async kind => {
    const config: QuestionnaireResultConfig = { ...generatedResultConfig, rules: [{ title: '选项命中', conditions: [
      { kind: 'option', componentId: 'score-question', optionId: 'score-yes' },
      ...(kind === 'mixed' ? [{ kind: 'score' as const, lineId: 'all', min: 0, max: 4 }] : []),
    ] }] };
    api.aiDraft.mockResolvedValueOnce({ ...generatedSelectable, resultConfig: config });
    renderButton();
    await requestDraft(true);
    await screen.findByRole('region', { name: 'AI 候选预览' });
    fireEvent.click(screen.getByRole('tab', { name: '结果分类' }));
    const option = screen.getByLabelText('候选规则1条件1选项');
    fireEvent.mouseDown(option);
    fireEvent.keyDown(option, { key: 'ArrowDown', keyCode: 40 });
    fireEvent.keyDown(option, { key: 'Enter', keyCode: 13 });
    fireEvent.keyDown(option, { key: 'Escape', keyCode: 27 });
    expect(screen.getByRole('button', { name: '应用问卷与结果' }).hasAttribute('disabled')).toBe(false);
    fireEvent.click(screen.getByRole('tab', { name: '答案试算' }));
    chooseLastTrialOption();
    expect(await screen.findByText('0 分 · 选项命中')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '应用问卷与结果' }));
    await waitFor(() => expect(currentDraft().resultConfig?.rules[0].conditions[0]).toEqual({
      kind: 'option', componentId: 'score-question', optionId: 'score-no',
    }));
    expect(currentDraft().resultConfig?.rules[0].conditions).toHaveLength(kind === 'mixed' ? 2 : 1);
  }, 15_000);

  it('取消整次生成会中止请求，迟到响应不会恢复候选或覆盖下一次生成', async () => {
    const pending = deferred<QuestionnaireAiDraft>();
    api.aiDraft.mockReturnValueOnce(pending.promise).mockResolvedValueOnce(generatedWithResults);
    const before = JSON.stringify(currentDraft());
    renderButton();
    await requestDraft(true);
    const signal = api.aiDraft.mock.calls[0][2] as AbortSignal;
    fireEvent.click(screen.getByRole('button', { name: /^取\s*消$/ }));
    expect(signal.aborted).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'AI 生成草稿' }));
    fireEvent.click(screen.getByRole('button', { name: '生成候选草稿' }));
    await screen.findByText('问卷与结果分类已生成，共 3 类（包含默认结果）');
    await act(async () => { pending.resolve(generated); await pending.promise; });
    expect(screen.getByText('问卷与结果分类已生成，共 3 类（包含默认结果）')).toBeTruthy();
    expect(api.aiDraft).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(currentDraft())).toBe(before);
  });

  it('问卷或账号会话变化后，迟到的合并响应不能预览或改写当前内容', async () => {
    const pending = deferred<QuestionnaireAiDraft>();
    api.aiDraft.mockReturnValueOnce(pending.promise);
    const view = renderButton();
    await requestDraft(true);
    const signal = api.aiDraft.mock.calls[0][2] as AbortSignal;
    await act(async () => {
      resetEditor(41, oldContent);
      authStore.token = 'Bearer another-account';
    });
    view.rerender(<App><AiDraftButton id={41} /></App>);
    const beforeLateResponse = JSON.stringify(currentDraft());
    await act(async () => { pending.resolve(generatedWithResults); await pending.promise; });

    expect(signal.aborted).toBe(true);
    expect(screen.queryByRole('region', { name: 'AI 候选预览' })).toBeNull();
    expect(JSON.stringify(currentDraft())).toBe(beforeLateResponse);
  });

  it('离开编辑器后中止请求，迟到响应不会更新已卸载界面', async () => {
    const pending = deferred<QuestionnaireAiDraft>();
    api.aiDraft.mockReturnValueOnce(pending.promise);
    const view = renderButton();
    await requestDraft();
    const signal = api.aiDraft.mock.calls[0][2] as AbortSignal;
    view.unmount();
    expect(signal.aborted).toBe(true);
    await act(async () => { pending.resolve(generated); await pending.promise; });
    expect(currentDraft().page_name).toBe('当前标题');
  });
});
