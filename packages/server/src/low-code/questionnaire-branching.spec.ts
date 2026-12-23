import { DataSource } from 'typeorm';
import { QuestionnaireBranching, QuestionnaireContent } from '@lowcode/share';
import { Component, ComponentData, Page } from './entities/low-code.eneity';
import { QuestionnaireManagement } from './questionnaire-management';
import { LowCodeService } from './low-code.service';
import { TCurrentUser } from '../utils/GetUserMessTool';

const owner = { id: 7 } as TCurrentUser;
const lines: QuestionnaireBranching = { lines: [
  { id: 'main', name: '主线', onFinish: 'end' },
  { id: 'followup', name: '补充', onFinish: 'return' },
] };
const content = (): QuestionnaireContent => ({ page_name: '分支问卷', desc: '', tdk: '', branching: structuredClone(lines), components: [
  { id: 'q1', type: 'radio', options: { options: [{ id: 'yes', value: '是', nextLine: 'followup' }] } },
  { id: 'q2', type: 'input', options: { title: '主线问题' } },
  { id: 'q3', type: 'input', options: { lineId: 'followup', title: '补充问题' } },
] });

describe('LC-011 branching management', () => {
  it.each(['detail', 'saveDraft', 'copy', 'publish', 'statistics'] as const)(
    'rejects cross-account %s before accessing answers or changing snapshots', async operation => {
      const page = Object.assign(new Page(), { id: 11, account_id: owner.id, published: true,
        components: ['51'], branching: structuredClone(lines), draft: content() });
      const before = structuredClone(page);
      const other = { id: 8 } as TCurrentUser;
      const manager = {
        findOne: jest.fn(async (_type: unknown, query: { where: { id: number; account_id: number } }) =>
          query.where.id === page.id && query.where.account_id === page.account_id ? page : null),
        findBy: jest.fn(), find: jest.fn(), countBy: jest.fn(), create: jest.fn(),
        save: jest.fn(), update: jest.fn(), delete: jest.fn(),
      };
      const db = { manager, transaction: (...args: any[]) => args[args.length - 1](manager) } as unknown as DataSource;
      const service = new LowCodeService(db);
      const result = operation === 'saveDraft'
        ? service.saveDraft(page.id, content(), other) : service[operation](page.id, other);
      await expect(result).rejects.toThrow('问卷不存在或无权访问');
      expect(manager.findOne).toHaveBeenCalledWith(Page, expect.objectContaining({
        where: { id: page.id, account_id: other.id },
      }));
      for (const method of ['findBy', 'find', 'countBy', 'create', 'save', 'update', 'delete'] as const) {
        expect(manager[method]).not.toHaveBeenCalled();
      }
      expect(page).toEqual(before);
    },
  );

  it.each(['saveDraft', 'publish'] as const)(
    'rejects %s with existing answers and preserves draft and published snapshots', async operation => {
      const page = Object.assign(new Page(), { id: 11, account_id: owner.id, published: true,
        components: ['51'], branching: structuredClone(lines), draft: content() });
      const publishedComponents = [Object.assign(new Component(), { id: 51, type: 'input', options: { title: '已发布问题' } })];
      const before = structuredClone({ page, publishedComponents });
      const manager = {
        findOne: jest.fn().mockResolvedValue(page), countBy: jest.fn().mockResolvedValue(1),
        findBy: jest.fn().mockResolvedValue(publishedComponents), create: jest.fn(),
        save: jest.fn(), update: jest.fn(), delete: jest.fn(),
      };
      const db = { transaction: (...args: any[]) => args[args.length - 1](manager) } as unknown as DataSource;
      const service = new LowCodeService(db);
      const changed = { ...content(), page_name: '尝试覆盖原草稿' };
      const result = operation === 'saveDraft'
        ? service.saveDraft(page.id, changed, owner) : service.publish(page.id, owner);
      await expect(result).rejects.toThrow('已有 1 份答卷，请复制为新问卷草稿继续编辑');
      expect(manager.countBy).toHaveBeenCalledWith(ComponentData, { page_id: page.id });
      for (const method of ['findBy', 'create', 'save', 'update', 'delete'] as const) {
        expect(manager[method]).not.toHaveBeenCalled();
      }
      expect({ page, publishedComponents }).toEqual(before);
    },
  );

  it('accepts legacy drafts without branching but rejects invalid references and unsupported jumps', async () => {
    const service = new QuestionnaireManagement({} as DataSource);
    const legacy = content(); delete legacy.branching;
    legacy.components[0].options.options![0] = { id: 'yes', value: '是' };
    legacy.components = legacy.components.slice(0, 2);
    expect(service.content(legacy)).toEqual(legacy);

    const invalidTarget = content();
    invalidTarget.components[0].options.options![0].nextLine = 'missing';
    expect(() => service.content(invalidTarget)).toThrow('引用的答题线不存在');
    const transaction = jest.fn();
    const protectedService = new QuestionnaireManagement({ transaction } as unknown as DataSource);
    await expect(protectedService.saveDraft(11, invalidTarget, owner)).rejects.toThrow('引用的答题线不存在');
    expect(transaction).not.toHaveBeenCalled();

    const invalidType = content();
    invalidType.components[0].type = 'checkbox';
    expect(() => service.content(invalidType)).toThrow('当前题型不能设置跳转');

    const emptyName = content();
    emptyName.branching!.lines[1].name = '  ';
    expect(() => service.content(emptyName)).toThrow('答题线配置格式无效');

    const missingMain = content();
    missingMain.branching!.lines = [];
    expect(() => service.content(missingMain)).toThrow('答题线配置格式无效');
  });

  it('remaps line identities and all references when copying a draft', async () => {
    const source = Object.assign(new Page(), { id: 11, account_id: owner.id, published: true, draft: content() });
    const manager = {
      findOne: jest.fn().mockResolvedValue(source),
      countBy: jest.fn().mockResolvedValue(0),
      create: jest.fn((_type: unknown, values: unknown) => values),
      save: jest.fn(async (_type: unknown, values: any) => ({ ...values, id: 12 })),
    };
    const db = { transaction: (...args: any[]) => args[args.length - 1](manager) } as unknown as DataSource;
    const copy = await new QuestionnaireManagement(db).copy(source.id, owner);
    const copiedLines = copy.draft.branching!.lines;
    expect(copiedLines.map(line => line.id)).not.toEqual(lines.lines.map(line => line.id));
    expect(copy.draft.components[0].options.options![0].nextLine).toBe(copiedLines[1].id);
    expect(copy.draft.components[2].options.lineId).toBe(copiedLines[1].id);
    expect(source.draft!.branching).toEqual(lines);
  });

  it('publishes remapped branch snapshots and rejects invalid publish data before replacing components', async () => {
    const page = Object.assign(new Page(), { id: 11, account_id: owner.id, published: true, draft: content(), components: ['51'] });
    let componentId = 50;
    const manager = {
      findOne: jest.fn().mockResolvedValue(page),
      countBy: jest.fn().mockResolvedValue(0),
      delete: jest.fn(),
      create: jest.fn((_type: unknown, values: unknown) => values),
      save: jest.fn(async (_type: unknown, values: any) => Object.assign(new Component(), { ...values, id: ++componentId })),
      update: jest.fn(),
    };
    const db = { transaction: (...args: any[]) => args[args.length - 1](manager) } as unknown as DataSource;
    const service = new LowCodeService(db);
    await service.publish(page.id, owner);
    const snapshot = manager.update.mock.calls[0][2] as Partial<Page>;
    const branchId = snapshot.branching!.lines[1].id;
    const savedComponents = manager.save.mock.calls.map(call => call[1] as Component);
    expect(snapshot.branching!.lines.map(line => line.id)).not.toEqual(lines.lines.map(line => line.id));
    expect(savedComponents[0].options.options[0].nextLine).toBe(branchId);
    expect(savedComponents[2].options.lineId).toBe(branchId);

    const invalid = content();
    invalid.components[0].options.options![0].nextLine = 'missing';
    page.draft = invalid;
    manager.delete.mockClear(); manager.update.mockClear();
    await expect(service.publish(page.id, owner)).rejects.toThrow('引用的答题线不存在');
    expect(manager.delete).not.toHaveBeenCalled();
    expect(manager.update).not.toHaveBeenCalled();
  });

  it('returns only the published snapshot, not a later draft edit', async () => {
    const published = Object.assign(new Page(), { id: 11, published: true, components: [], branching: lines,
      draft: { ...content(), branching: { lines: [{ id: 'draft-only', name: '草稿线', onFinish: 'return' as const }] } } });
    const manager = { findOne: jest.fn().mockResolvedValue(published), findBy: jest.fn().mockResolvedValue([]) };
    const db = { transaction: (...args: any[]) => args[args.length - 1](manager) } as unknown as DataSource;
    const result = await new LowCodeService(db).getPublic(published.id);
    expect(result.branching).toEqual(lines);
    expect(result.branching?.lines[0].id).not.toBe('draft-only');
  });

  it('counts each published question reached by replaying every submission path', async () => {
    const page = Object.assign(new Page(), { id: 11, account_id: owner.id, published: true,
      components: ['1', '2', '3'], branching: structuredClone(lines), draft: content(), result_config: null });
    const publishedComponents = [
      Object.assign(new Component(), { id: 1, type: 'radio', options: { options: [
        { id: 'yes', value: '是', nextLine: 'followup' }, { id: 'no', value: '否' },
      ] } }),
      Object.assign(new Component(), { id: 2, type: 'input', options: { title: '主线问题' } }),
      Object.assign(new Component(), { id: 3, type: 'input', options: { lineId: 'followup', title: '补充问题' } }),
    ];
    const answers = [
      { id: 1, props: [{ id: 1, value: 'yes' }, { id: 2, value: '主线回答' }, { id: 3, value: '支线回答' }] },
      { id: 2, props: [{ id: 1, value: 'no' }, { id: 2, value: '主线回答' }] },
    ];
    const manager = { findOne: jest.fn().mockResolvedValue(page),
      findBy: jest.fn().mockResolvedValue(publishedComponents),
      find: jest.fn().mockResolvedValue(answers) };
    const db = { transaction: (...args: any[]) => args[args.length - 1](manager) } as unknown as DataSource;
    const result = await new LowCodeService(db).statistics(page.id, owner);
    expect(result.components.map(component => [component.id, component.reachedCount])).toEqual([[1, 2], [2, 2], [3, 1]]);
  });
});

describe('LC-011 path submission validation', () => {
  const setup = () => {
    const page = Object.assign(new Page(), { id: 11, published: true, components: ['1', '2', '3'], branching: structuredClone(lines),
      stopped: false, starts_at: null, ends_at: null });
    const components = [
      { id: 1, type: 'radio', options: { options: [
        { id: 'branch', value: '补充', nextLine: 'followup' }, { id: 'continue', value: '继续' }, { id: 'end', value: '结束', nextLine: 'end' },
      ] } },
      { id: 2, type: 'input', options: {} },
      { id: 3, type: 'input', options: { lineId: 'followup' } },
    ];
    const manager = { findOne: jest.fn().mockResolvedValue(page), findBy: jest.fn().mockResolvedValue(components),
      findOneBy: jest.fn().mockResolvedValue(null), update: jest.fn(),
      create: jest.fn((_type: unknown, values: unknown) => values), save: jest.fn().mockResolvedValue({ id: 1 }) };
    const db = { transaction: (...args: any[]) => args[args.length - 1](manager) } as unknown as DataSource;
    return { page, components, manager, service: new LowCodeService(db) };
  };

  it('rejects hidden answers and missing path values without writing, then permits a corrected retry', async () => {
    const { manager, service } = setup();
    for (const props of [
      [{ id: 1, value: 'continue' }, { id: 2, value: '主线' }, { id: 3, value: '隐藏题' }],
      [{ id: 1, value: 'branch' }, { id: 2, value: '主线' }],
      [{ id: 1, value: 'branch' }, { id: 2, value: '主线' }, { id: 3, value: '  ' }],
      [{ id: 2, value: '主线' }],
      [{ id: 1, value: 'continue' }, { id: 1, value: 'continue' }],
      [{ id: 1, value: 'unknown' }],
    ]) {
      await expect(service.postQuestionData({ visitorId: '00000000-0000-4000-8000-000000000001', page_id: 11, props })).rejects.toThrow();
      expect(manager.save).not.toHaveBeenCalled();
      expect(manager.update).not.toHaveBeenCalled();
    }
    await service.postQuestionData({ visitorId: '00000000-0000-4000-8000-000000000001', page_id: 11, props: [{ id: 1, value: 'continue' }, { id: 2, value: '主线' }] });
    expect(manager.save).toHaveBeenCalledWith(ComponentData, expect.objectContaining({ props: [{ id: 1, value: 'continue' }, { id: 2, value: '主线' }] }));
  });

  it('accepts full submissions ended by a choice, a branch, or normal main completion', async () => {
    const { page, manager, service } = setup();
    await service.postQuestionData({ visitorId: '00000000-0000-4000-8000-000000000002', page_id: 11, props: [{ id: 1, value: 'end' }] });
    page.branching!.lines[1].onFinish = 'end';
    await service.postQuestionData({ visitorId: '00000000-0000-4000-8000-000000000003', page_id: 11, props: [{ id: 1, value: 'branch' }, { id: 3, value: '补充' }] });
    page.branching!.lines[1].onFinish = 'return';
    await service.postQuestionData({ visitorId: '00000000-0000-4000-8000-000000000004', page_id: 11, props: [{ id: 1, value: 'branch' }, { id: 3, value: '补充' }, { id: 2, value: '主线' }] });
    expect(manager.save).toHaveBeenCalledTimes(3);
  });
});
