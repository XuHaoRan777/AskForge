import type { PostQuestionDataRequest, PublishedQuestionnaire } from '@lowcode/share';

// 服务端渲染在运行时读 RELEASE_INTERNAL_API_BASE_URL（容器内直连后端），未设置时回退公开地址；
// 浏览器只能用构建时写入的 NEXT_PUBLIC_API_BASE_SERVICE_URL。
function apiBase() {
  if (typeof window === 'undefined') {
    return process.env.RELEASE_INTERNAL_API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_SERVICE_URL;
  }
  return process.env.NEXT_PUBLIC_API_BASE_SERVICE_URL;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(apiBase() + path, { ...options, cache: 'no-store' });
  } catch {
    throw new Error('暂时无法连接服务，请稍后重试');
  }
  let result: { code: number; data: T; msg?: string };
  try {
    result = await response.json();
  } catch {
    throw new Error('服务响应异常，请稍后重试');
  }
  if (!response.ok || !result || result.code !== 0) {
    throw new Error(result?.msg || '请求失败，请稍后重试');
  }
  return result.data;
}

export async function getReleaseData(id: string): Promise<PublishedQuestionnaire> {
  const data = await request<PublishedQuestionnaire>('/low_code/release?id=' + encodeURIComponent(id));
  if (!data) throw new Error('问卷不可用');
  return data;
}

export async function isQuestionDataPosted(id: number, visitorId: string): Promise<boolean> {
  return request<boolean>('/low_code/is_question_data_posted?page_id=' + id + '&visitorId=' + encodeURIComponent(visitorId));
}

export async function submitQuestionData(data: PostQuestionDataRequest): Promise<string> {
  const result = await request<{ data: boolean; msg: string }>('/low_code/question_data', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (result?.data !== true) throw new Error(result?.msg || '提交失败，请重试');
  return result.msg;
}
