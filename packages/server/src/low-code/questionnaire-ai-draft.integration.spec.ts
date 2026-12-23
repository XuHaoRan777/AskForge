import 'reflect-metadata';
import { DataSource, type EntityManager } from 'typeorm';
import { calculateQuestionnaireResult } from '@lowcode/share';
import type { QuestionnaireAiDraft } from '@lowcode/share';
import { Component, ComponentData, Page } from './entities/low-code.eneity';
import { LowCodeService } from './low-code.service';
import { QuestionnaireAiDraftService } from './questionnaire-ai-draft';
import { TCurrentUser } from '../utils/GetUserMessTool';

const suite = process.env.MYSQL_HOST ? describe : describe.skip;
const owner = { id: -1794182408 } as TCurrentUser;
const other = { id: -1794182409 } as TCurrentUser;
const generated: QuestionnaireAiDraft = { page_name: '候选', desc: '', tdk: '', components: [{
  id: 'candidate-question', type: 'radio', options: { title: '满意度', defaultRadio: null,
    options: [{ id: 'candidate-yes', value: '满意' }, { id: 'candidate-no', value: '不满意' }] },
}], resultConfig: { enabled: true, optionScores: [{ componentId: 'candidate-question', optionId: 'candidate-yes', score: 4 }],
  rules: [{ title: '待改善', conditions: [{ kind: 'option', componentId: 'candidate-question', optionId: 'candidate-no' }] }],
  fallback: { title: '良好', description: '整体体验符合预期' } } };
const request = { prompt: '生成满意度题与结果', questionCount: 1, generateResults: true, resultCount: 2 };

function setup(answerCount = 0) {
  const events: string[] = [];
  const page = { id: 42, account_id: owner.id, draft: generated } as Page;
  const manager = {
    findOne: jest.fn(async (_entity: unknown, options: { where: { id: number; account_id: number } }) => {
      events.push('owned');
      return options.where.id === page.id && options.where.account_id === page.account_id ? page : null;
    }),
    countBy: jest.fn(async () => { events.push('editable'); return answerCount; }),
    save: jest.fn(), update: jest.fn(), delete: jest.fn(),
  };
  const db = { transaction: jest.fn(async (operation: (manager: EntityManager) => Promise<unknown>) =>
    operation(manager as unknown as EntityManager)) };
  const upstream = { generate: jest.fn(async () => { events.push('ai'); return generated; }) };
  return { service: new LowCodeService(db as unknown as DataSource, upstream as unknown as QuestionnaireAiDraftService), manager, upstream, events };
}

describe('LC-013 merged AI draft authorization and edit protection', () => {
  it('checks ownership and edit protection before the single provider call without writing the candidate', async () => {
    const { service, manager, upstream, events } = setup();
    await expect(service.generateAiDraft(42, request, owner)).resolves.toEqual(generated);
    expect(events).toEqual(['owned', 'editable', 'ai']);
    expect(upstream.generate).toHaveBeenCalledTimes(1);
    expect(upstream.generate).toHaveBeenCalledWith(request);
    for (const write of [manager.save, manager.update, manager.delete]) expect(write).not.toHaveBeenCalled();
  });

  it('rejects invalid, missing and cross-account requests before generation', async () => {
    const { service, upstream } = setup();
    await expect(service.generateAiDraft(0, request, owner)).rejects.toThrow('身份无效');
    await expect(service.generateAiDraft(2147483647, request, owner)).rejects.toThrow('不存在或无权访问');
    await expect(service.generateAiDraft(42, request, other)).rejects.toThrow('不存在或无权访问');
    expect(upstream.generate).not.toHaveBeenCalled();
  });

  it.each(['saveDraft', 'publish'] as const)('continues to reject cross-account %s', async method => {
    const { service, manager } = setup();
    const operation = method === 'saveDraft' ? service.saveDraft(42, generated, other) : service.publish(42, other);
    await expect(operation).rejects.toThrow('不存在或无权访问');
    expect(manager.save).not.toHaveBeenCalled();
    expect(manager.update).not.toHaveBeenCalled();
  });

  it('rejects an answered questionnaire before generation', async () => {
    const { service, upstream, events } = setup(1);
    await expect(service.generateAiDraft(42, request, owner)).rejects.toThrow('请复制');
    expect(events).toEqual(['owned', 'editable']);
    expect(upstream.generate).not.toHaveBeenCalled();
  });
});

suite('LC-013 AI draft authorization and persistence on existing MySQL', () => {
  let db: DataSource;
  let service: LowCodeService;
  const ids = new Set<number>();
  const upstream = { generate: jest.fn().mockResolvedValue(generated) };

  beforeAll(async () => {
    db = new DataSource({ type: 'mysql', host: process.env.MYSQL_HOST, port: Number(process.env.MYSQL_PORT),
      username: process.env.MYSQL_USER, password: process.env.MYSQL_PASSWORD, database: process.env.MYSQL_DATABASE,
      entities: [Page, Component, ComponentData], synchronize: false, timezone: 'Z' });
    await db.initialize();
    service = new LowCodeService(db, upstream as unknown as QuestionnaireAiDraftService);
  });

  afterAll(async () => {
    if (db?.isInitialized) {
      try {
        for (const id of ids) {
          await db.manager.delete(Page, { id, account_id: owner.id });
          expect(await db.manager.countBy(Component, { page_id: id })).toBe(0);
          expect(await db.manager.countBy(ComponentData, { page_id: id })).toBe(0);
        }
        expect(await db.manager.countBy(Page, { account_id: owner.id })).toBe(0);
      } finally { await db.destroy(); }
    }
  });

  beforeEach(() => upstream.generate.mockClear());

  it('checks a valid owned questionnaire before calling generation and does not write page content', async () => {
    const page = await service.create(owner); ids.add(page.id);
    const before = await db.manager.findOneByOrFail(Page, { id: page.id });
    await expect(service.generateAiDraft(page.id, request, owner)).resolves.toEqual(generated);
    expect(upstream.generate).toHaveBeenCalledWith(request);
    expect(await db.manager.findOneByOrFail(Page, { id: page.id })).toEqual(before);
    expect(await db.manager.countBy(Component, { page_id: page.id })).toBe(0);
  });

  it('rejects invalid, nonexistent and foreign questionnaire IDs without calling generation', async () => {
    const page = await service.create(owner); ids.add(page.id);
    await expect(service.generateAiDraft(0, request, owner)).rejects.toThrow('身份无效');
    await expect(service.generateAiDraft(2147483647, request, owner)).rejects.toThrow('不存在或无权访问');
    await expect(service.generateAiDraft(page.id, request, other)).rejects.toThrow('不存在或无权访问');
    expect(upstream.generate).not.toHaveBeenCalled();
  });

  it('rejects a questionnaire with answers before calling generation', async () => {
    const page = await service.create(owner); ids.add(page.id);
    await db.manager.save(ComponentData, db.manager.create(ComponentData, { page_id: page.id, user: 'LC013-test', props: [] }));
    await expect(service.generateAiDraft(page.id, request, owner)).rejects.toThrow('请复制');
    expect(upstream.generate).not.toHaveBeenCalled();
  });

  it('saves an applied candidate, remaps both score and option-condition references on copy/publish, and keeps results private', async () => {
    const page = await service.create(owner); ids.add(page.id);
    const candidate = await service.generateAiDraft(page.id, request, owner);
    await service.saveDraft(page.id, candidate, owner);
    expect((await service.detail(page.id, owner)).draft).toEqual(generated);
    const copy = await service.copy(page.id, owner); ids.add(copy.id);
    const copiedQuestion = copy.draft.components[0];
    expect(copy.draft.resultConfig?.optionScores[0].componentId).toBe(copiedQuestion.id);
    expect(copy.draft.resultConfig?.rules[0].conditions[0]).toEqual({ kind: 'option', componentId: copiedQuestion.id, optionId: 'candidate-no' });
    expect(copiedQuestion.id).not.toBe('candidate-question');
    await service.publish(copy.id, owner);
    const published = await service.getPublic(copy.id);
    const statistics = await service.statistics(copy.id, owner);
    const publishedQuestion = published.components[0];
    expect(published).not.toHaveProperty('resultConfig');
    expect(statistics.resultConfig?.optionScores[0].componentId).toBe(String(publishedQuestion.id));
    expect(statistics.resultConfig?.rules[0].conditions[0]).toEqual({ kind: 'option', componentId: String(publishedQuestion.id), optionId: 'candidate-no' });
    expect(calculateQuestionnaireResult(statistics.resultConfig, published.components, { [publishedQuestion.id]: 'candidate-yes' }))
      .toMatchObject({ score: 4, title: '良好', matchedRuleIndex: null });
  });
});
