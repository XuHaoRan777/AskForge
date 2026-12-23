import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PublishedQuestionnaire } from '@lowcode/share';
import ComponentRender from '../../../../release/src/components/ComponentRender';

const api = vi.hoisted(() => ({ isQuestionDataPosted: vi.fn(), submitQuestionData: vi.fn() }));
vi.mock('@/api/antdLowCodeSubmitApi', () => api);
vi.mock('@lowcode/share', async importOriginal => {
  const share = await importOriginal<typeof import('@lowcode/share')>();
  const Control = ({ title, text, defaultRadio, onUpdate }: {
    title: string; text?: string; defaultRadio?: string; onUpdate?: (value: string) => void;
  }) => <section><h2>{title}</h2><span>{text || defaultRadio}</span>
    {title === '路径' ? <>
      <button onClick={() => onUpdate?.('a')}>选择 A</button>
      <button onClick={() => onUpdate?.('b')}>选择 B</button>
      <button onClick={() => onUpdate?.('continue')}>继续</button>
    </> : <button onClick={() => onUpdate?.('已填写')}>填写</button>}
  </section>;
  return { ...share, getComponentByType: () => Control,
    QuestionnaireThemeFrame: ({ children }: { children: ReactNode }) => <main>{children}</main> };
});

const published: PublishedQuestionnaire = {
  id: 11, page_name: '分支答题', desc: '', tdk: '', starts_at: null, ends_at: null,
  collection_status: 'open', fillMode: 'all', componentIds: ['1', '2', '3', '4'],
  branching: { lines: [
    { id: 'main', name: '主线', onFinish: 'end' },
    { id: 'a', name: '支线 A', onFinish: 'return' },
    { id: 'b', name: '支线 B', onFinish: 'return' },
  ] },
  components: [
    { id: 1, type: 'radio', options: { title: '路径', options: [
      { id: 'a', value: '选择 A', nextLine: 'a' }, { id: 'b', value: '选择 B', nextLine: 'b' },
      { id: 'continue', value: '继续' },
    ] } },
    { id: 2, type: 'input', options: { title: '主线题' } },
    { id: 3, type: 'input', options: { lineId: 'a', title: 'A题' } },
    { id: 4, type: 'input', options: { lineId: 'b', title: 'B题' } },
  ],
};

afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('LC-011 published branching', () => {
  it('submits only the current route after replaying a changed choice', async () => {
    api.isQuestionDataPosted.mockResolvedValue(false);
    api.submitQuestionData.mockResolvedValue('ok');
    render(<ComponentRender data={published} />);
    await waitFor(() => expect(screen.queryByText('暂时无法查询提交状态，请重新加载')).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: '选择 A' }));
    fireEvent.click(screen.getAllByRole('button', { name: '填写' })[0]);
    fireEvent.click(screen.getByRole('button', { name: '选择 B' }));
    fireEvent.click(screen.getAllByRole('button', { name: '填写' })[0]);
    fireEvent.click(screen.getAllByRole('button', { name: '填写' })[1]);
    fireEvent.click(screen.getByRole('button', { name: '提交问卷' }));
    await waitFor(() => expect(api.submitQuestionData).toHaveBeenCalledWith({ page_id: 11, props: [
      { id: 1, value: 'b' }, { id: 4, value: '已填写' }, { id: 2, value: '已填写' },
    ] }));
    expect(screen.getByText('提交成功，感谢您的参与')).toBeTruthy();
    expect(api.submitQuestionData.mock.calls[0][0].props.some((answer: { id: number }) => answer.id === 3)).toBe(false);
  });
});
