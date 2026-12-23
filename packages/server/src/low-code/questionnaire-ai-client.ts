import { BadGatewayException, GatewayTimeoutException, Logger, ServiceUnavailableException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

const timeoutMs = 60_000;
const maxAttempts = 2;
const logger = new Logger('QuestionnaireAi');

function readConfig(unavailableMessage: string) {
  const baseUrl = process.env.OPENAI_BASE_URL?.trim();
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  const model = process.env.OPENAI_MODEL?.trim();
  if (!baseUrl || !apiKey || !model) throw new ServiceUnavailableException(unavailableMessage);
  try {
    const base = new URL(baseUrl);
    if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password || base.search || base.hash) {
      throw new Error('invalid endpoint');
    }
    const path = base.pathname.replace(/\/+$/, '');
    return { endpoint: `${base.origin}${path}/chat/completions`, apiKey, model };
  } catch {
    throw new ServiceUnavailableException(unavailableMessage);
  }
}

function responseContent(value: unknown, invalidMessage: string): string {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new BadGatewayException(invalidMessage);
  const choices = (value as Record<string, unknown>).choices;
  if (!Array.isArray(choices) || !choices[0] || typeof choices[0] !== 'object' || Array.isArray(choices[0])) {
    throw new BadGatewayException(invalidMessage);
  }
  const message = (choices[0] as Record<string, unknown>).message;
  if (!message || typeof message !== 'object' || Array.isArray(message) || typeof (message as Record<string, unknown>).content !== 'string') {
    throw new BadGatewayException(invalidMessage);
  }
  return (message as Record<string, string>).content;
}

function responseFinishReason(value: unknown): string {
  const reason = (value as { choices?: { finish_reason?: unknown }[] } | null)?.choices?.[0]?.finish_reason;
  // A provider may put arbitrary text here; only known protocol labels may enter logs.
  return typeof reason === 'string' && ['stop', 'length', 'content_filter', 'tool_calls', 'function_call'].includes(reason)
    ? reason : 'unknown';
}

export async function requestQuestionnaireAiJson(systemPrompt: string, userPrompt: string,
  invalidMessage: string, unavailableMessage: string): Promise<unknown> {
  const config = readConfig(unavailableMessage);
  const requestId = randomUUID();
  const startedAt = Date.now();
  let phase = 'headers';
  let attempt = 0;
  let status = 0;
  let outputChars = 0;
  const inputChars = systemPrompt.length + userPrompt.length;
  const log = (event: string, details: Record<string, number | string> = {}) => {
    // Only fixed labels, timings and sizes: never log prompts, responses, URLs or errors.
    logger.log({ event, requestId, stage: 'draft', attempt, phase, elapsedMs: Date.now() - startedAt,
      status, inputChars, outputChars, ...details });
  };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const init: RequestInit = {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: config.model, temperature: 0.2, response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }] }),
      signal: controller.signal,
    };
    log('request_started');
    let response: Response | undefined;
    for (attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const attemptStartedAt = Date.now();
      try {
        response = await fetch(config.endpoint, init);
      } catch {
        if (controller.signal.aborted) throw new GatewayTimeoutException('AI 生成超时，请稍后重试');
        if (attempt < maxAttempts) {
          log('retry', { reason: 'network', waitMs: Date.now() - attemptStartedAt });
          continue;
        }
        throw new BadGatewayException('AI 服务暂时不可用，请稍后重试');
      }
      status = response.status;
      log('headers_received', { waitMs: Date.now() - attemptStartedAt });
      const retryable = response.status === 502 || response.status === 503 || response.status === 504;
      if (response.ok || !retryable || attempt === maxAttempts) break;
      log('retry', { reason: 'http', status: response.status });
    }
    if (!response) throw new BadGatewayException('AI 服务暂时不可用，请稍后重试');
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) throw new BadGatewayException('AI 服务认证失败，请联系管理员检查配置');
      if (response.status === 429) throw new BadGatewayException('AI 服务繁忙，请稍后重试');
      if (response.status >= 500) throw new BadGatewayException('AI 服务暂时不可用，请稍后重试');
      throw new BadGatewayException('AI 生成请求失败，请联系管理员检查服务配置');
    }
    phase = 'body';
    const bodyStartedAt = Date.now();
    let payload: unknown;
    try { payload = await response.json(); } catch {
      if (controller.signal.aborted) throw new GatewayTimeoutException('AI 生成超时，请稍后重试');
      throw new BadGatewayException(invalidMessage);
    }
    log('body_received', { readMs: Date.now() - bodyStartedAt, finishReason: responseFinishReason(payload) });
    phase = 'parse';
    const content = responseContent(payload, invalidMessage);
    outputChars = content.length;
    let parsed: unknown;
    try { parsed = JSON.parse(content); } catch { throw new BadGatewayException(invalidMessage); }
    log('json_parsed');
    return parsed;
  } catch (error) {
    log('request_failed', { reason: controller.signal.aborted ? 'timeout' :
      phase === 'headers' ? 'upstream' : 'invalid_response' });
    if (error instanceof BadGatewayException || error instanceof GatewayTimeoutException || error instanceof ServiceUnavailableException) throw error;
    if (controller.signal.aborted) throw new GatewayTimeoutException('AI 生成超时，请稍后重试');
    throw new BadGatewayException('AI 服务暂时不可用，请稍后重试');
  } finally {
    clearTimeout(timeout);
  }
}
