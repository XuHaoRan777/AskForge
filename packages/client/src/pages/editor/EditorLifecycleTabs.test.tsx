import { App } from 'antd';
import type { ReactNode } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { QuestionnaireEndPage, QuestionnaireWelcomePage, type QuestionnaireContent } from '@lowcode/share';
import { editorComponents, editorPage, resetEditor } from '../../store/editorSession';
import EditorCanvas from './EditorCanvas';
import ThemeFields from './rightpanel/ThemeFields';

vi.mock('../../hooks', async importOriginal => {
  const hooks = await importOriginal<typeof import('../../hooks')>();
  return { ...hooks, useComponentKeyPress: vi.fn() };
});
vi.mock('../../components/dragSortable/SortableContainer', () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
vi.mock('../../components/dragSortable/SortableItem', () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
vi.mock('./componentTool/ComponentToolbar', () => ({ ComponentToolbar: () => null }));
vi.mock('./componentRenderer', () => ({ generateComponent: () => null }));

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
beforeEach(() => resetEditor(901, { page_name: '演示问卷', desc: '问卷说明', tdk: '', theme: { preset: 'default' }, components: [] }));
afterEach(() => cleanup());

function renderEditor() {
  return render(<App><ThemeFields /><EditorCanvas store={editorComponents} /></App>);
}

describe('LC-009 editor lifecycle tabs', () => {
  it('opens on filling and keeps new lifecycle pages disabled until enabled', () => {
    renderEditor();
    expect(screen.getByRole('tab', { name: '填写页' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tab', { name: '欢迎页' }).getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByRole('tab', { name: '结束页' }).getAttribute('aria-disabled')).toBe('true');

    fireEvent.click(screen.getByRole('switch', { name: '启用欢迎页' }));
    fireEvent.click(screen.getByRole('tab', { name: '欢迎页' }));
    expect(document.querySelector('[data-questionnaire-page="welcome"]')).toBeTruthy();
    expect(screen.getByText('演示问卷')).toBeTruthy();
    expect(screen.getByText('欢迎参与本次问卷')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '开始答题' }));
    expect(screen.getByRole('tab', { name: '填写页' }).getAttribute('aria-selected')).toBe('true');

    fireEvent.click(screen.getByRole('switch', { name: '启用结束页' }));
    fireEvent.click(screen.getByRole('tab', { name: '结束页' }));
    expect(document.querySelector('[data-questionnaire-page="end"]')?.textContent).toContain('感谢您的参与');
  });

  it('infers a legacy welcome page and returns to filling without deleting its config', () => {
    const legacy: QuestionnaireContent = { page_name: '旧问卷', desc: '', tdk: '', theme: {
      preset: 'ocean', logoUrl: 'https://example.com/logo.png', welcomeText: '沿用旧欢迎语',
    }, components: [] };
    act(() => resetEditor(902, legacy));
    renderEditor();
    expect(screen.getByRole('tab', { name: '欢迎页' }).getAttribute('aria-disabled')).not.toBe('true');
    fireEvent.click(screen.getByRole('tab', { name: '欢迎页' }));
    expect(document.querySelector('[data-questionnaire-page="welcome"]')?.textContent).toContain('沿用旧欢迎语');

    fireEvent.click(screen.getByRole('switch', { name: '启用欢迎页' }));
    expect(screen.getByRole('tab', { name: '填写页' }).getAttribute('aria-selected')).toBe('true');
    expect(editorPage.theme.welcomePage).toEqual({ enabled: false, layout: 'centered', buttonText: '开始答题' });
    expect(editorPage.theme.welcomeText).toBe('沿用旧欢迎语');
    expect(screen.getByRole('tab', { name: '欢迎页' }).getAttribute('aria-disabled')).toBe('true');
  });

  it('renders the legacy cover layout with the new template and ignores saved background images', () => {
    const content: QuestionnaireContent = { page_name: '封面缺省问卷', desc: '', tdk: '', theme: {
      preset: 'default', coverUrl: 'https://example.com/old-cover.png',
      welcomePage: { enabled: true, layout: 'cover', buttonText: '开始答题' },
    }, components: [] };
    act(() => resetEditor(903, content));
    renderEditor();
    fireEvent.click(screen.getByRole('tab', { name: '欢迎页' }));
    const page = document.querySelector('[data-questionnaire-page="welcome"]');
    expect(page?.querySelector('img[alt="问卷封面"]')).toBeNull();
    expect(page?.querySelector('[data-layout="cover"]')).toBeTruthy();
    expect(screen.getByRole('heading', { name: '封面缺省问卷' })).toBeTruthy();
  });

  it('edits one shared page template and copy while preserving it through toggle and reload', async () => {
    const view = renderEditor();
    expect(screen.getByRole('radiogroup', { name: '主题颜色' })).toBeTruthy();
    expect(screen.queryByText('主题套装')).toBeNull();
    expect(screen.queryByLabelText('问卷封面 URL')).toBeNull();
    fireEvent.click(screen.getByRole('switch', { name: '启用欢迎页' }));
    fireEvent.click(screen.getByRole('switch', { name: '启用结束页' }));
    const templateSelect = screen.getByRole('combobox', { name: '页面样式套装' });
    expect(templateSelect.closest('.ant-select')).toBeTruthy();
    fireEvent.mouseDown(templateSelect);
    fireEvent.keyDown(templateSelect, { key: 'ArrowDown', keyCode: 40 });
    fireEvent.keyDown(templateSelect, { key: 'ArrowDown', keyCode: 40 });
    fireEvent.keyDown(templateSelect, { key: 'Enter', keyCode: 13 });
    await waitFor(() => expect(editorPage.theme.pageLayout).toBe('card'));
    expect(editorPage.theme.welcomePage?.layout).toBe('card');
    expect(editorPage.theme.endPage?.layout).toBe('card');
    fireEvent.change(screen.getByRole('textbox', { name: '欢迎语' }), { target: { value: '第一行\n第二行' } });
    fireEvent.change(screen.getByRole('textbox', { name: '开始答题按钮' }), { target: { value: '立即参与' } });
    fireEvent.change(screen.getByRole('textbox', { name: '感谢语' }), { target: { value: '谢谢你的反馈' } });
    fireEvent.click(screen.getByRole('radio', { name: '清爽蓝' }));
    fireEvent.click(screen.getByRole('tab', { name: '欢迎页' }));
    expect(document.querySelector('[data-questionnaire-page="welcome"] [data-layout="card"]')).toBeTruthy();
    expect(screen.getByRole('button', { name: '立即参与' })).toBeTruthy();
    fireEvent.click(screen.getByRole('switch', { name: '启用欢迎页' }));
    fireEvent.click(screen.getByRole('switch', { name: '启用欢迎页' }));
    const saved = JSON.parse(JSON.stringify(editorPage.theme));
    view.unmount();
    act(() => resetEditor(904, { page_name: '重新打开', desc: '', tdk: '', theme: saved, components: [] }));
    renderEditor();
    expect(screen.getByRole('combobox', { name: '页面样式套装' })).toBeTruthy();
    expect(editorPage.theme.pageLayout).toBe('card');
    expect(editorPage.theme.welcomePage?.layout).toBe('card');
    expect(editorPage.theme.preset).toBe('ocean');
    expect(editorPage.theme.welcomeText).toBe('第一行\n第二行');
    expect(editorPage.theme.welcomePage?.buttonText).toBe('立即参与');
    fireEvent.click(screen.getByRole('tab', { name: '结束页' }));
    expect(document.querySelector('[data-questionnaire-page="end"] [data-layout="card"]')).toBeTruthy();
    expect(screen.getByRole('heading', { name: '谢谢你的反馈' })).toBeTruthy();
  });

  it.each(['centered', 'cover', 'card', 'orbit'] as const)('uses the saved %s template and logo on both shared pages', layout => {
    const theme = { preset: 'warm' as const, logoUrl: 'https://example.com/logo.png',
      coverUrl: 'https://example.com/ignored-cover.png', welcomeText: '欢迎了解',
      pageLayout: layout,
      welcomePage: { enabled: true, layout, buttonText: '进入调查' },
      endPage: { enabled: true, layout, thankYouText: '感谢反馈' } };
    const onStart = vi.fn();
    const view = render(<QuestionnaireWelcomePage theme={theme} title="调查邀请" onStart={onStart} />);
    expect(document.querySelector(`[data-questionnaire-page="welcome"] [data-layout="${layout}"]`)).toBeTruthy();
    expect(screen.getByRole('img', { name: '品牌标志' }).getAttribute('src')).toBe(theme.logoUrl);
    expect(screen.queryByRole('img', { name: '问卷封面' })).toBeNull();
    expect(screen.getByText('欢迎了解')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '进入调查' }));
    expect(onStart).toHaveBeenCalledOnce();
    view.rerender(<QuestionnaireEndPage theme={theme} />);
    expect(document.querySelector(`[data-questionnaire-page="end"] [data-layout="${layout}"]`)).toBeTruthy();
    expect(screen.getByRole('img', { name: '品牌标志' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: '感谢反馈' })).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
