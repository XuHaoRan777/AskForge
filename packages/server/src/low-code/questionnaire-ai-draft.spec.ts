import { normalizeQuestionnaireAiDraft, QuestionnaireAiDraftService, validateQuestionnaireAiDraftRequest } from './questionnaire-ai-draft';
import { Logger } from '@nestjs/common';

const envKeys = ['OPENAI_BASE_URL', 'OPENAI_API_KEY', 'OPENAI_MODEL'] as const;
const originalEnv = new Map(envKeys.map(key => [key, process.env[key]]));
const originalFetch = globalThis.fetch;
const service = new QuestionnaireAiDraftService();
const request = { prompt: '  一份新员工入职体验问卷  ', questionCount: 2 };
const modelDraft = {
  page_name: '新员工入职体验', desc: '了解入职流程', tdk: '员工, 入职',
  components: [
    { type: 'input', title: '你的姓名' },
    { type: 'radio', title: '入职指引是否清晰？', choices: ['清晰', '不清晰'] },
    { type: 'titleText', title: '感谢你的反馈' },
  ],
};
const resultRequest = { ...request, generateResults: true, resultCount: 2 };
const resultConfig = { enabled: true, optionScores: [{ componentId: 'q2', optionId: 'q2o1', score: 4 }],
  rules: [{ title: '清晰', description: '入职体验顺畅', conditions: [
    { kind: 'option', componentId: 'q2', optionId: 'q2o1' },
    { kind: 'score', lineId: 'all', min: 4, max: 4 },
  ] }], fallback: { title: '需要支持', description: '建议进一步沟通' } };

function okResponse(content: string) {
  return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content } }] }) } as Response;
}

beforeEach(() => {
  process.env.OPENAI_BASE_URL = 'https://service.example.invalid/v1';
  process.env.OPENAI_API_KEY = '<secret>';
  process.env.OPENAI_MODEL = 'configured-test-model';
  globalThis.fetch = jest.fn() as unknown as typeof fetch;
  jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
  jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  envKeys.forEach(key => {
    if (originalEnv.get(key) === undefined) delete process.env[key];
    else process.env[key] = originalEnv.get(key)!;
  });
  globalThis.fetch = originalFetch;
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('AI questionnaire draft generation', () => {
  it('validates request bounds and rejects fields outside the prompt/count contract', async () => {
    await expect(service.generate({ prompt: '  ', questionCount: 1 })).rejects.toThrow('1～2000');
    await expect(service.generate({ prompt: 'x'.repeat(2001), questionCount: 1 })).rejects.toThrow('1～2000');
    await expect(service.generate({ prompt: 'ok', questionCount: 0 })).rejects.toThrow('1～20');
    await expect(service.generate({ prompt: 'ok', questionCount: 1, accountId: 1 })).rejects.toThrow('1～2000');
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('requires at least two result classes only when result generation is selected', async () => {
    await expect(service.generate({ ...request, generateResults: true })).rejects.toThrow();
    await expect(service.generate({ ...request, generateResults: true, resultCount: 1 })).rejects.toThrow();
    await expect(service.generate({ ...request, generateResults: true, resultCount: 11 })).rejects.toThrow('2～10');
    await expect(service.generate({ ...request, generateResults: false, resultCount: 2 })).rejects.toThrow();
    await expect(service.generate({ ...request, enhanceLayout: 'yes' })).rejects.toThrow();
    expect(globalThis.fetch).not.toHaveBeenCalled();
    expect(validateQuestionnaireAiDraftRequest({ ...request, generateResults: true, resultCount: 10 }).resultCount).toBe(10);
  });

  it.each(envKeys)('turns off only this feature when %s is missing', async key => {
    delete process.env[key];
    await expect(service.generate(request)).rejects.toThrow('尚未配置');
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('sends only the request prompt and question count, then returns normalized shared components', async () => {
    (globalThis.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValueOnce(okResponse(JSON.stringify(modelDraft)));
    const result = await service.generate(request);
    const [url, init] = (globalThis.fetch as jest.MockedFunction<typeof fetch>).mock.calls[0];
    const body = JSON.parse(String(init?.body));
    expect(url).toBe('https://service.example.invalid/v1/chat/completions');
    expect(new Headers(init?.headers).get('authorization')).toBe('Bearer <secret>');
    expect(body.messages[1].content).toBe(JSON.stringify({ prompt: request.prompt.trim(), questionCount: 2 }));
    expect(Object.keys(JSON.parse(body.messages[1].content)).sort()).toEqual(['prompt', 'questionCount']);
    expect(result).toMatchObject({ page_name: '新员工入职体验', desc: '了解入职流程', tdk: '员工, 入职' });
    expect(result.components.map(component => component.type)).toEqual(['input', 'radio', 'titleText']);
    expect(result.components[0].options).toMatchObject({ title: '你的姓名', text: '' });
    expect(result.components[1].options.options).toEqual([
      { id: expect.any(String), value: '清晰' }, { id: expect.any(String), value: '不清晰' },
    ]);
    const allIds = result.components.flatMap(component => [component.id, ...((component.options.options as { id: string }[] | undefined)?.map(option => option.id) ?? [])]);
    expect(new Set(allIds).size).toBe(allIds.length);
  });

  it('normalizes opt-in display components and selected page copy without counting display components as questions', async () => {
    const selectedRequest = { ...request, enhanceLayout: true, generateWelcomePage: true, generateEndPage: true,
      generateResults: true, resultCount: 3 };
    const selectedDraft = { ...modelDraft, components: [
      { type: 'alert', message: '先阅读说明', description: '内容由创建者维护' },
      { type: 'input', title: '姓名' },
      { type: 'split', text: '基本信息' },
      { type: 'radio', title: '是否推荐？', choices: ['是', '否'] },
    ], pageCopy: { welcomeText: '欢迎参与体验', welcomeButtonText: '开始', thankYouText: '感谢你的反馈' } };
    (globalThis.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValueOnce(okResponse(JSON.stringify(selectedDraft)));

    const result = await service.generate(selectedRequest);

    const [, init] = (globalThis.fetch as jest.MockedFunction<typeof fetch>).mock.calls[0];
    const body = JSON.parse(String(init?.body));
    expect(JSON.parse(body.messages[1].content)).toEqual({ prompt: request.prompt.trim(), questionCount: 2,
      enhanceLayout: true, generateWelcomePage: true, generateEndPage: true, generateResults: true, resultCount: 3 });
    expect(result.pageCopy).toEqual(selectedDraft.pageCopy);
    expect(result.components.map(component => component.type)).toEqual(['alert', 'input', 'split', 'radio']);
    expect(result.components[0].options).toMatchObject({ message: '先阅读说明', description: '内容由创建者维护', type: 'info', closable: false });
    expect(result.components[2].options).toMatchObject({ text: '基本信息', variant: 'solid', orientation: 'center' });
    expect(result.components[3].options.options).toEqual([
      { id: expect.any(String), value: '是' }, { id: expect.any(String), value: '否' },
    ]);
    expect(result.components[0].id).not.toBe(result.components[3].options.options[0].id);
    expect(result).not.toHaveProperty('resultConfig');
  });

  it('generates questions and rules in one request and restores references to this candidate only', async () => {
    (globalThis.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValueOnce(okResponse(JSON.stringify({ ...modelDraft, resultConfig })));
    const result = await service.generate(resultRequest);
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    const body = JSON.parse(String((globalThis.fetch as jest.MockedFunction<typeof fetch>).mock.calls[0][1]?.body));
    expect(JSON.parse(body.messages[1].content)).toEqual({ ...resultRequest, prompt: request.prompt.trim() });
    expect(body.messages[0].content).toContain('本次一次性生成题目与 resultConfig');
    expect(body.messages[0].content).toContain('lineId 固定为 all');
    // 模型照抄顶层结构示例：示例里的规则必须带 conditions，否则它会漏写、整组结果被丢
    expect(body.messages[0].content).toContain('"rules":[{"conditions":[{');
    expect(body.messages[0].content).toContain('conditions 必填且不能省略');
    // 模型曾给 select 漏写 choices，整份草稿被拒；三种选择题都要有带 choices 的示例
    expect(body.messages[0].content).toContain('{"type":"select","title":"问题","choices":["甲","乙"]}');
    const question = result.components[1];
    const option = question.options.options[0];
    expect(result.resultConfig).toEqual({ ...resultConfig,
      optionScores: [{ componentId: question.id, optionId: option.id, score: 4 }],
      rules: [{ ...resultConfig.rules[0], conditions: [
        { kind: 'option', componentId: question.id, optionId: option.id },
        { kind: 'score', lineId: 'all', min: 4, max: 4 },
      ] }],
    });
    expect(Logger.prototype.warn).not.toHaveBeenCalled();
  });

  it('accepts option-only rules, overlapping score rules and optional descriptions in the new structure', () => {
    const rules = [
      { title: '按选项', conditions: [{ kind: 'option', componentId: 'q2', optionId: 'q2o1' }] },
      { title: '按分数', conditions: [{ kind: 'score', lineId: 'all', min: 0, max: 4 }] },
      { title: '另一分档', conditions: [{ kind: 'score', lineId: 'all', min: 0, max: 2 }] },
    ];
    const result = normalizeQuestionnaireAiDraft({ ...modelDraft, resultConfig: { ...resultConfig, rules, fallback: { title: '其他' } } },
      { ...resultRequest, resultCount: 4 });
    expect(result.resultConfig?.rules.map(rule => rule.title)).toEqual(['按选项', '按分数', '另一分档']);
    expect(result.resultConfig?.fallback).toEqual({ title: '其他' });
  });

  it('accepts ten total categories and rejects larger or mismatched totals without discarding questions', () => {
    const rules = Array.from({ length: 9 }, (_, index) => ({ title: `分类${index + 1}`,
      conditions: [{ kind: 'score', lineId: 'all', min: index, max: index }] }));
    const selected = { ...resultRequest, resultCount: 10 };
    expect(normalizeQuestionnaireAiDraft({ ...modelDraft, resultConfig: { ...resultConfig, rules } }, selected).resultConfig?.rules).toHaveLength(9);
    expect(normalizeQuestionnaireAiDraft({ ...modelDraft, resultConfig: { ...resultConfig, rules: [...rules, rules[0]] } }, selected))
      .not.toHaveProperty('resultConfig');
    expect(normalizeQuestionnaireAiDraft({ ...modelDraft, resultConfig }, selected)).not.toHaveProperty('resultConfig');
  });

  it.each([
    undefined, null,
    { ...resultConfig, enabled: false },
    { ...resultConfig, ranges: [] },
    { ...resultConfig, rules: [] },
    { ...resultConfig, fallback: { title: '' } },
    { ...resultConfig, optionScores: [{ componentId: 'q2', optionId: 'q2o1', score: 101 }] },
    { ...resultConfig, optionScores: [{ componentId: 'q2', optionId: 'q2o1', score: 0.5 }] },
    { ...resultConfig, optionScores: [...resultConfig.optionScores, resultConfig.optionScores[0]] },
    { ...resultConfig, optionScores: [{ componentId: 'q2', optionId: 'q3o1', score: 4 }] },
    { ...resultConfig, rules: [{ title: '私密规则', conditions: [] }] },
    { ...resultConfig, rules: [{ title: '私密规则', conditions: [{ kind: 'option', componentId: 'missing', optionId: 'q2o1' }] }] },
    { ...resultConfig, rules: [{ title: '私密规则', conditions: [{ kind: 'option', componentId: 'q2', optionId: 'q1o1' }] }] },
    { ...resultConfig, rules: [{ title: '私密规则', conditions: [{ kind: 'score', lineId: 'main', min: 0, max: 4 }] }] },
    { ...resultConfig, rules: [{ title: '私密规则', conditions: [{ kind: 'score', lineId: 'all', min: -1, max: 4 }] }] },
    { ...resultConfig, rules: [{ title: '私密规则', conditions: [{ kind: 'score', lineId: 'all', min: 5, max: 4 }] }] },
    { ...resultConfig, rules: [{ title: '<script>私密规则</script>', conditions: resultConfig.rules[0].conditions }] },
  ])('omits invalid result rules while retaining valid questions (%j)', async invalid => {
    (globalThis.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValueOnce(okResponse(JSON.stringify({ ...modelDraft, resultConfig: invalid })));
    const result = await service.generate(resultRequest);
    expect(result.page_name).toBe(modelDraft.page_name);
    expect(result.components).toHaveLength(modelDraft.components.length);
    expect(result).not.toHaveProperty('resultConfig');
    expect(Logger.prototype.warn).toHaveBeenCalledWith({ event: 'validation_failed', stage: 'results',
      reason: expect.stringMatching(/^result_(fields|count|config|line|text)$/), path: 'resultConfig' });
    const logs = JSON.stringify([...(Logger.prototype.log as jest.Mock).mock.calls, ...(Logger.prototype.warn as jest.Mock).mock.calls]);
    for (const text of ['私密', modelDraft.page_name, request.prompt.trim(), '<secret>']) expect(logs).not.toContain(text);
  });

  it('ignores unsolicited results when generation is off and rejects an invalid question section even if rules are present', () => {
    expect(normalizeQuestionnaireAiDraft({ ...modelDraft, resultConfig }, { ...request, generateResults: false }))
      .not.toHaveProperty('resultConfig');
    expect(Logger.prototype.warn).not.toHaveBeenCalled();
    expect(() => normalizeQuestionnaireAiDraft({ ...modelDraft, components: null, resultConfig: null }, resultRequest))
      .toThrow('草稿格式无效');
  });

  it('records one request duration, HTTP status and input/output sizes without logging private text', async () => {
    jest.useFakeTimers();
    const content = JSON.stringify({ ...modelDraft, resultConfig });
    (globalThis.fetch as jest.MockedFunction<typeof fetch>).mockImplementationOnce(async () => {
      await new Promise(resolve => setTimeout(resolve, 120));
      return { ok: true, status: 200, json: async () => {
        await new Promise(resolve => setTimeout(resolve, 80));
        return { choices: [{ message: { content } }] };
      } } as Response;
    });
    const pending = service.generate(resultRequest);
    await jest.advanceTimersByTimeAsync(200);
    await pending;
    const entries = (Logger.prototype.log as jest.Mock).mock.calls.map(([entry]) => entry);
    expect(new Set(entries.map(entry => entry.requestId)).size).toBe(1);
    expect(entries[entries.length - 1]).toMatchObject({ event: 'json_parsed', stage: 'draft', elapsedMs: 200, status: 200,
      inputChars: expect.any(Number), outputChars: content.length });
    expect(JSON.stringify(entries)).not.toContain(request.prompt.trim());
    expect(JSON.stringify(entries)).not.toContain(resultConfig.rules[0].description);
  });

  it.each([
    [401, '认证失败'], [403, '认证失败'], [429, '繁忙'], [500, '暂时不可用'], [400, '检查服务配置'],
  ])('maps upstream HTTP %i to a safe user message', async (status, message) => {
    (globalThis.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValueOnce({
      ok: false, status, json: async () => ({ error: '<secret> upstream detail' }),
    } as Response);
    if (status === 502 || status === 503 || status === 504) {
      (globalThis.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValueOnce({
        ok: false, status, json: async () => ({ error: '<secret> upstream detail' }),
      } as Response);
    }
    const errorMessage = await service.generate(request).then(() => '', reason => reason instanceof Error ? reason.message : String(reason));
    expect(errorMessage).toContain(message);
    expect(errorMessage).not.toContain('<secret> upstream detail');
    expect(globalThis.fetch).toHaveBeenCalledTimes(status === 502 || status === 503 || status === 504 ? 2 : 1);
  });

  it('retries a network failure once, then returns a safe service error', async () => {
    (globalThis.fetch as jest.MockedFunction<typeof fetch>)
      .mockRejectedValueOnce(new Error('<secret> network detail'))
      .mockRejectedValueOnce(new Error('<secret> network detail'));
    await expect(service.generate(request)).rejects.toThrow('AI 服务暂时不可用');
    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
  });

  it('retries a transient upstream 502 once within the existing timeout', async () => {
    (globalThis.fetch as jest.MockedFunction<typeof fetch>)
      .mockResolvedValueOnce({ ok: false, status: 502, json: async () => ({}) } as Response)
      .mockResolvedValueOnce(okResponse(JSON.stringify(modelDraft)));

    const result = await service.generate(request);

    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
    expect(result.page_name).toBe('新员工入职体验');
  });

  it.each([
    '',
    'not JSON',
    JSON.stringify({ ...modelDraft, page_name: 4 }),
    JSON.stringify({ ...modelDraft, desc: null }),
    JSON.stringify({ ...modelDraft, components: 'invalid' }),
    JSON.stringify({ page_name: '坏题型', desc: '', tdk: '', components: [{ type: 'richText', title: '不允许' }, { type: 'input', title: '另一题' }] }),
    JSON.stringify({ ...modelDraft, components: [{ type: 'split', text: '未开启排版增强' }, { type: 'input', title: '另一题' }] }),
    JSON.stringify({ page_name: '数量错误', desc: '', tdk: '', components: [{ type: 'input', title: '仅一题' }] }),
    JSON.stringify({ page_name: '非法选项', desc: '', tdk: '', components: [{ type: 'radio', title: '选择', choices: ['重复', '重复'] }, { type: 'input', title: '另一题' }] }),
    JSON.stringify({ page_name: '附加内容', desc: '', tdk: '', components: [{ type: 'input', title: '姓名', html: '<script>' }, { type: 'input', title: '反馈' }] }),
    JSON.stringify({ ...modelDraft, pageCopy: { welcomeText: '未请求的页面' } }),
    JSON.stringify({ ...modelDraft, components: [{ type: 'alert', message: '<script>危险</script>' }, { type: 'input', title: '另一题' }] }),
    JSON.stringify({ ...modelDraft, components: [{ type: 'alert', message: '查看素材', url: 'https://example.com/image.png' }, { type: 'input', title: '另一题' }] }),
  ])('rejects malformed or unsupported model content without exposing it', async content => {
    (globalThis.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValueOnce(okResponse(content));
    await expect(service.generate(request)).rejects.toThrow('草稿格式无效');
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  it('normalizes all allowed input types and rejects invalid choice values', async () => {
    const components = [
      { type: 'input', title: '单行' }, { type: 'textArea', title: '多行' },
      ...['radio', 'checkbox', 'select'].map(type => ({ type, title: type, choices: ['甲', '乙'] })),
    ];
    (globalThis.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValueOnce(okResponse(JSON.stringify({ ...modelDraft, components })));
    const result = await service.generate({ prompt: '五类题', questionCount: 5 });
    expect(result.components.map(component => component.type)).toEqual(['input', 'textArea', 'radio', 'checkbox', 'select']);
    expect(result.components[3].options.defaultChecked).toEqual([]);
    expect(result.components[4].options).toMatchObject({ multiple: false, defaultSelected: [], filterable: false });
    (globalThis.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValueOnce(okResponse(JSON.stringify({ ...modelDraft,
      components: [{ type: 'radio', title: '类型错误', choices: ['甲', 2] }, { type: 'input', title: '姓名' }],
    })));
    await expect(service.generate(request)).rejects.toThrow('草稿格式无效');
  });

  it.each([
    [{ ...modelDraft, desc: null }, 'text_type', 'desc'],
    [{ ...modelDraft, page_name: 'x'.repeat(256) }, 'page_name_length', 'page_name'],
    [{ ...modelDraft, components: [{ type: 'input', title: '私密题目' }] }, 'question_count', 'components'],
    [{ ...modelDraft, components: [{ type: 'radio', title: '私密题目', choices: [' 私密选项 ', '私密选项'] }] },
      'duplicate_choices', 'components[0].choices'],
    [{ ...modelDraft, components: [{ type: 'input', title: '私密题目', unexpectedPrivateKey: '私密值' }] },
      'component_fields', 'components[0]'],
  ])('logs a safe reason and path for draft validation failures (%s)', async (draft, reason, path) => {
    (globalThis.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValueOnce(okResponse(JSON.stringify(draft)));
    await expect(service.generate(request)).rejects.toThrow('草稿格式无效');
    expect(Logger.prototype.warn).toHaveBeenCalledTimes(1);
    expect(Logger.prototype.warn).toHaveBeenCalledWith({ event: 'validation_failed', stage: 'draft', reason, path });
    const logs = JSON.stringify([...(Logger.prototype.log as jest.Mock).mock.calls, ...(Logger.prototype.warn as jest.Mock).mock.calls]);
    for (const privateText of ['私密', 'unexpectedPrivateKey', '<secret>', request.prompt.trim(), modelDraft.page_name]) {
      expect(logs).not.toContain(privateText);
    }
  });

  it.each([
    ['length', 'length'],
    ['content_filter', 'content_filter'],
    ['<secret> private provider reason', 'unknown'],
  ])('records only known finish reasons when model JSON is incomplete (%s)', async (finishReason, expected) => {
    (globalThis.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValueOnce({ ok: true, status: 200,
      json: async () => ({ choices: [{ finish_reason: finishReason, message: { content: '{"page_name":' } }] }),
    } as Response);
    await expect(service.generate(request)).rejects.toThrow('草稿格式无效');
    expect(Logger.prototype.log).toHaveBeenCalledWith(expect.objectContaining({ event: 'body_received', finishReason: expected }));
    expect(Logger.prototype.log).toHaveBeenLastCalledWith(expect.objectContaining({ event: 'request_failed', phase: 'parse' }));
    expect(JSON.stringify((Logger.prototype.log as jest.Mock).mock.calls)).not.toContain('<secret>');
    expect(Logger.prototype.warn).not.toHaveBeenCalled();
  });

  it('identifies a timeout while reading the merged response body and does not retry it', async () => {
    jest.useFakeTimers();
    (globalThis.fetch as jest.MockedFunction<typeof fetch>).mockImplementationOnce(async (_input, init) => ({
      ok: true, status: 200,
      json: () => new Promise((_, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('<secret> response body detail')), { once: true });
      }),
    } as Response));
    const pending = expect(service.generate(resultRequest)).rejects.toThrow('生成超时');
    await jest.advanceTimersByTimeAsync(60_000);
    await pending;
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    expect(Logger.prototype.log).toHaveBeenLastCalledWith(expect.objectContaining({
      event: 'request_failed', phase: 'body', reason: 'timeout', elapsedMs: 60_000, status: 200,
    }));
    const logs = JSON.stringify([...(Logger.prototype.log as jest.Mock).mock.calls, ...(Logger.prototype.warn as jest.Mock).mock.calls]);
    for (const privateText of ['<secret>', request.prompt.trim(), modelDraft.page_name]) expect(logs).not.toContain(privateText);
  });

  it('keeps waiting past 30 seconds and aborts the upstream request at exactly 60 seconds', async () => {
    jest.useFakeTimers();
    (globalThis.fetch as jest.MockedFunction<typeof fetch>).mockImplementationOnce((_input, init) => new Promise((_, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
    }));
    const pending = service.generate(request);
    const settled = pending.then(
      () => new Error('request unexpectedly resolved'),
      reason => reason instanceof Error ? reason : new Error(String(reason)),
    );
    await jest.advanceTimersByTimeAsync(30_000);
    const signal = (globalThis.fetch as jest.MockedFunction<typeof fetch>).mock.calls[0][1]?.signal;
    expect(signal?.aborted).toBe(false);
    await jest.advanceTimersByTimeAsync(29_999);
    expect(signal?.aborted).toBe(false);
    await jest.advanceTimersByTimeAsync(1);
    expect(signal?.aborted).toBe(true);
    expect((await settled).message).toContain('生成超时');
  });
});
