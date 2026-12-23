import type { ReactNode } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { QuestionnaireContent } from '@lowcode/share';
import { editorComponents, resetEditor } from '../../store/editorSession';
import Preview from './preview';

vi.mock('react-router-dom', async importOriginal => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return { ...actual, useParams: () => ({ id: '901' }), useNavigate: () => vi.fn() };
});
vi.mock('../../api/questionnaires', () => ({ questionnaires: { detail: vi.fn() } }));
vi.mock('../../components/ManagementHeader', () => ({ default: () => null }));
vi.mock('../../components/PageShell', () => ({
  default: ({ children }: { children: ReactNode }) => <main>{children}</main>,
  PageContent: ({ children }: { children: ReactNode }) => <section>{children}</section>,
}));
vi.mock('./componentRenderer', () => ({ generateComponent: () => <div data-testid="preview-question">题目控件</div> }));

function draft(welcomeEnabled: boolean, fillMode: 'all' | 'step' = 'all'): QuestionnaireContent {
  return {
    page_name: '预览问卷',
    desc: '问卷说明',
    tdk: '',
    fillMode,
    theme: {
      preset: 'default',
      welcomeText: '欢迎说明',
      welcomePage: { enabled: welcomeEnabled, layout: 'centered', buttonText: '开始答题' },
      endPage: { enabled: true, layout: 'centered', thankYouText: '谢谢参与' },
    },
    components: [
      { id: 'question-1', type: 'input', options: { title: '问题一', placeholder: '答案一' } },
      { id: 'question-2', type: 'input', options: { title: '问题二', placeholder: '答案二' } },
    ],
  };
}

beforeEach(() => resetEditor(901, draft(true)));
afterEach(() => cleanup());

describe('LC-009 draft preview lifecycle', () => {
  it('opens on the enabled welcome page and starts the filling preview from its button', () => {
    render(<Preview />);

    expect(screen.getByText('欢迎说明')).toBeTruthy();
    expect(screen.queryByRole('textbox')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '开始答题' }));
    expect(screen.getByPlaceholderText('答案一')).toBeTruthy();
  });

  it('opens directly on filling when the welcome page is disabled', () => {
    resetEditor(901, draft(false));
    render(<Preview />);

    expect(screen.queryByRole('button', { name: '开始答题' })).toBeNull();
    expect(screen.getByPlaceholderText('答案一')).toBeTruthy();
  });

  it('uses the fetched draft lifecycle setting when the current editor belongs to another questionnaire', async () => {
    resetEditor(900, draft(false));
    const { questionnaires } = await import('../../api/questionnaires');
    vi.mocked(questionnaires.detail).mockResolvedValue({ draft: draft(true) } as never);
    render(<Preview />);

    expect(await screen.findByText('欢迎说明')).toBeTruthy();
    expect(screen.queryByRole('textbox')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '开始答题' }));
    expect(screen.getByPlaceholderText('答案一')).toBeTruthy();
    expect(editorComponents.sortableCompConfig).toHaveLength(2);
  });

  it('previews submission and the enabled end page without submitting an answer', () => {
    render(<Preview />);
    fireEvent.click(screen.getByRole('button', { name: '开始答题' }));
    fireEvent.change(screen.getByPlaceholderText('答案一'), { target: { value: '合成答案一' } });
    fireEvent.change(screen.getByPlaceholderText('答案二'), { target: { value: '合成答案二' } });
    fireEvent.click(screen.getByRole('button', { name: '提交问卷' }));

    expect(screen.getByText('谢谢参与')).toBeTruthy();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('previews stepwise navigation and uses a generic success message when the end page is disabled', () => {
    resetEditor(901, { ...draft(false, 'step'), theme: {
      preset: 'default', endPage: { enabled: false, layout: 'centered', thankYouText: '不显示的感谢语' },
    } });
    render(<Preview />);

    expect(screen.getByText('第 1/2 题')).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText('答案一'), { target: { value: '合成答案一' } });
    fireEvent.click(screen.getByRole('button', { name: '下一题' }));
    expect(screen.getByText('第 2/2 题')).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText('答案二'), { target: { value: '合成答案二' } });
    fireEvent.click(screen.getByRole('button', { name: '提交问卷' }));

    expect(screen.getByText('提交成功，感谢您的参与')).toBeTruthy();
    expect(screen.queryByText('不显示的感谢语')).toBeNull();
  });
});
