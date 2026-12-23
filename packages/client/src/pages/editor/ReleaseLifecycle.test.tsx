import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PublishedQuestionnaire } from '@lowcode/share';
import ComponentRender from '../../../../release/src/components/ComponentRender';
import { isQuestionDataPosted, submitQuestionData } from '../../../../release/src/api/antdLowCodeSubmitApi';

vi.mock('../../../../release/src/api/antdLowCodeSubmitApi', () => ({
  isQuestionDataPosted: vi.fn(),
  submitQuestionData: vi.fn(),
}));

const mockedIsQuestionDataPosted = vi.mocked(isQuestionDataPosted);
const mockedSubmitQuestionData = vi.mocked(submitQuestionData);

function questionnaire(fillMode: 'all' | 'step' = 'all', status: PublishedQuestionnaire['collection_status'] = 'open') {
  return {
    id: 901,
    page_name: '演示问卷',
    desc: '问卷说明',
    tdk: '',
    theme: {
      preset: 'ocean',
      welcomeText: '填写前说明',
      welcomePage: { enabled: true, layout: 'cover', buttonText: '开始答题' },
      endPage: { enabled: true, layout: 'card', thankYouText: '填写完成' },
    },
    fillMode,
    componentIds: ['101', '102'],
    components: [
      { id: 101, type: 'input', options: { title: '问题一', placeholder: '请回答问题一' } },
      { id: 102, type: 'input', options: { title: '问题二', placeholder: '请回答问题二' } },
    ],
    collection_status: status,
    starts_at: null,
    ends_at: null,
  } as PublishedQuestionnaire;
}

function renderQuestionnaire(data = questionnaire()) {
  return render(<ComponentRender data={data} />);
}

async function startQuestionnaire() {
  const start = await screen.findByRole('button', { name: '开始答题' });
  await waitFor(() => expect((start as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(start);
}

beforeEach(() => {
  mockedIsQuestionDataPosted.mockReset().mockResolvedValue(false);
  mockedSubmitQuestionData.mockReset().mockResolvedValue('提交成功');
});

afterEach(() => cleanup());

describe('LC-009 release lifecycle', () => {
  it.each(['all', 'step'] as const)('shows the enabled end page after confirmed %s-mode submission without a result card', async fillMode => {
    renderQuestionnaire(questionnaire(fillMode));
    await startQuestionnaire();

    fireEvent.change(screen.getByPlaceholderText('请回答问题一'), { target: { value: '答案一' } });
    if (fillMode === 'step') fireEvent.click(screen.getByRole('button', { name: '下一题' }));
    fireEvent.change(screen.getByPlaceholderText('请回答问题二'), { target: { value: '答案二' } });
    fireEvent.click(screen.getByRole('button', { name: '提交问卷' }));

    expect(await screen.findByText('填写完成')).toBeTruthy();
    expect(mockedSubmitQuestionData).toHaveBeenCalledWith({
      page_id: 901,
      props: [{ id: 101, value: '答案一' }, { id: 102, value: '答案二' }],
    });
    expect(screen.queryByText('隐藏结果标题')).toBeNull();
    expect(screen.queryByText('隐藏结果说明')).toBeNull();
  });

  it('keeps answers and the current step after a failed submit, then allows retry', async () => {
    mockedSubmitQuestionData.mockRejectedValueOnce(new Error('服务暂时不可用')).mockResolvedValueOnce('提交成功');
    renderQuestionnaire(questionnaire('step'));
    await startQuestionnaire();
    const answer = screen.getByPlaceholderText('请回答问题一') as HTMLInputElement;
    fireEvent.change(answer, { target: { value: '保留的答案' } });
    fireEvent.click(screen.getByRole('button', { name: '下一题' }));
    fireEvent.change(screen.getByPlaceholderText('请回答问题二'), { target: { value: '当前步骤答案' } });
    fireEvent.click(screen.getByRole('button', { name: '提交问卷' }));

    expect(await screen.findByText('服务暂时不可用')).toBeTruthy();
    expect(screen.getByText('第 2/2 题')).toBeTruthy();
    expect((screen.getByPlaceholderText('请回答问题二') as HTMLInputElement).value).toBe('当前步骤答案');
    expect(screen.queryByText('填写完成')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '上一题' }));
    expect((screen.getByPlaceholderText('请回答问题一') as HTMLInputElement).value).toBe('保留的答案');
    fireEvent.click(screen.getByRole('button', { name: '下一题' }));
    fireEvent.click(screen.getByRole('button', { name: '提交问卷' }));
    expect(await screen.findByText('填写完成')).toBeTruthy();
  });

  it('uses a generic success message when the end page is disabled', async () => {
    const data = questionnaire();
    data.theme = { ...data.theme!, endPage: { enabled: false, layout: 'centered', thankYouText: '不显示的感谢语' } };
    renderQuestionnaire(data);
    await startQuestionnaire();
    fireEvent.change(screen.getByPlaceholderText('请回答问题一'), { target: { value: '答案一' } });
    fireEvent.change(screen.getByPlaceholderText('请回答问题二'), { target: { value: '答案二' } });
    fireEvent.click(screen.getByRole('button', { name: '提交问卷' }));

    expect(await screen.findByText('提交成功，感谢您的参与')).toBeTruthy();
    expect(screen.queryByText('不显示的感谢语')).toBeNull();
    expect(screen.queryByText('隐藏结果标题')).toBeNull();
  });

  it('does not reveal the end page while submission is pending', async () => {
    let resolveSubmit!: (value: string) => void;
    mockedSubmitQuestionData.mockReturnValue(new Promise(resolve => { resolveSubmit = resolve; }));
    renderQuestionnaire();
    await startQuestionnaire();
    fireEvent.change(screen.getByPlaceholderText('请回答问题一'), { target: { value: '答案一' } });
    fireEvent.change(screen.getByPlaceholderText('请回答问题二'), { target: { value: '答案二' } });
    fireEvent.click(screen.getByRole('button', { name: '提交问卷' }));

    const submitButton = screen.getByText('提交问卷').closest('button') as HTMLButtonElement;
    await waitFor(() => expect(submitButton.disabled).toBe(true));
    expect(screen.queryByText('填写完成')).toBeNull();
    await act(async () => resolveSubmit('提交成功'));
    expect(await screen.findByText('填写完成')).toBeTruthy();
  });

  it('keeps the welcome action locked and exposes reload after submit-state lookup fails', async () => {
    mockedIsQuestionDataPosted.mockRejectedValueOnce(new Error('状态查询失败'));
    renderQuestionnaire();

    expect(await screen.findByText('状态查询失败')).toBeTruthy();
    expect((screen.getByRole('button', { name: '开始答题' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole('button', { name: '重新加载问卷' })).toBeTruthy();
  });

  it.each([
    ['stopped', '已停止收集'],
    ['not_started', '尚未开始收集'],
    ['expired', '已结束收集'],
    ['unpublished', '问卷尚未发布'],
  ] as const)('does not let the welcome action bypass %s status', async (status, message) => {
    renderQuestionnaire(questionnaire('all', status));

    expect(await screen.findByText(message)).toBeTruthy();
    expect(screen.queryByRole('button', { name: '开始答题' })).toBeNull();
    expect(screen.queryByRole('button', { name: '提交问卷' })).toBeNull();
    expect(mockedSubmitQuestionData).not.toHaveBeenCalled();
  });

  it('preserves the existing already-submitted message and does not reopen the form', async () => {
    mockedIsQuestionDataPosted.mockResolvedValue(true);
    renderQuestionnaire();

    expect(await screen.findByText('您已提交过问卷，感谢您的参与')).toBeTruthy();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByText('填写完成')).toBeNull();
  });

  it('does not add a submit button to a display-only questionnaire', async () => {
    const data = questionnaire();
    data.components = [];
    data.componentIds = [];
    renderQuestionnaire(data);
    await startQuestionnaire();

    expect(screen.queryByRole('button', { name: '提交问卷' })).toBeNull();
  });
});
