import requestApi from '../utils/request';
import type { AxiosRequestConfig } from 'axios';
import type { CollectionRange, QuestionnaireAiDraft, QuestionnaireAiDraftRequest,
  QuestionnaireContent, QuestionnaireDetail, QuestionnaireSummary, QuestionnaireStatistics } from '@lowcode/share';

async function api<T>(path: string, method = 'GET', data?: unknown, config?: Pick<AxiosRequestConfig, 'timeout' | 'signal'>): Promise<T> {
  const result = await requestApi(`/low_code/questionnaires${path}`, { method, data, ...config });
  if (result.code !== 0) throw new Error(result.msg ?? '操作失败');
  return result.data;
}
export const questionnaires = {
  list: () => api<QuestionnaireSummary[]>(''),
  create: () => api<QuestionnaireDetail>('', 'POST'),
  detail: (id: number) => api<QuestionnaireDetail>(`/${id}`),
  save: (id: number, content: QuestionnaireContent) => api<QuestionnaireDetail>(`/${id}/draft`, 'PUT', content),
  editCheck: (id: number) => api<{ count: number }>(`/${id}/edit-check`),
  aiDraft: (id: number, data: QuestionnaireAiDraftRequest, signal?: AbortSignal) =>
    api<QuestionnaireAiDraft>(`/${id}/ai-draft`, 'POST', data, { timeout: 70_000, signal }),
  copy: (id: number, content?: QuestionnaireContent) => api<QuestionnaireDetail>(`/${id}/copy`, 'POST', { content }),
  rename: (id: number, page_name: string) => api<QuestionnaireDetail>(`/${id}/name`, 'PUT', { page_name }),
  range: (id: number, range: CollectionRange) => api<QuestionnaireSummary>(`/${id}/range`, 'PUT', range),
  collection: (id: number, stopped: boolean) => api<QuestionnaireSummary>(`/${id}/collection`, 'PUT', { stopped }),
  remove: (id: number) => api<{ id: number }>(`/${id}`, 'DELETE'),
  publish: (id: number) => api<{ id: number }>(`/${id}/publish`, 'POST'),
  statistics: (id: number) => api<QuestionnaireStatistics>(`/${id}/statistics`),
};
