import 'reflect-metadata';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DataSource, EntityManager } from 'typeorm';
import { Page, Component, ComponentData } from './entities/low-code.eneity';
import { LowCodeService } from './low-code.service';
import { TCurrentUser } from '../utils/GetUserMessTool';
import { QuestionnaireContent } from '@lowcode/share';

const suite = process.env.MYSQL_HOST ? describe : describe.skip;
const visitor = (suffix: string) => `00000000-0000-4000-8000-${suffix.padStart(12, '0')}`;
describe('statistics published result projection without database', () => {
  const user = { id: 7 } as TCurrentUser;
  const config = { enabled: true, optionScores: [], rules: [{ title: '已发布结果', description: '说明',
    conditions: [{ kind: 'score' as const, lineId: 'all', min: 0, max: 5 }] }],
    fallback: { title: '默认结果', description: '' } };
  function setup(published: boolean, exists = true) {
    const page = { id: 1, page_name: '已发布标题', published, components: [], result_config: config,
      draft: { page_name: '草稿标题', resultConfig: { ...config, enabled: false } } };
    const manager = { findOne: jest.fn().mockResolvedValue(exists ? page : null),
      findBy: jest.fn().mockResolvedValue([]), find: jest.fn().mockResolvedValue([]) };
    const transaction = jest.fn(async (_level: string, callback: (value: unknown) => unknown) => callback(manager));
    const service = new LowCodeService({ transaction } as unknown as DataSource);
    return { service, manager, transaction };
  }
  it('returns published rules rather than draft rules in the same owned snapshot', async () => {
    const { service, manager, transaction } = setup(true);
    expect(await service.statistics(1, user)).toMatchObject({ page_name: '已发布标题', resultConfig: config });
    expect(manager.findOne).toHaveBeenCalledWith(Page, { where: { id: 1, account_id: 7 } });
    expect(transaction).toHaveBeenCalledWith('REPEATABLE READ', expect.any(Function));
  });
  it('returns no rules or answers before publication', async () => {
    const { service, manager } = setup(false);
    expect(await service.statistics(1, user)).toEqual({ id: 1, page_name: '草稿标题', resultConfig: null,
      branching: null, components: [], submissions: [] });
    expect(manager.find).not.toHaveBeenCalled();
    expect(manager.findBy).not.toHaveBeenCalled();
  });
  it('rejects inaccessible questionnaires before reading rules or answers', async () => {
    const { service, manager } = setup(true, false);
    await expect(service.statistics(1, user)).rejects.toThrow('无权访问');
    expect(manager.find).not.toHaveBeenCalled();
    expect(manager.findBy).not.toHaveBeenCalled();
  });
});
suite('LC-001 publication and collection on development MySQL', () => {
  let db: DataSource;
  let service: LowCodeService;
  const user = { id: -1792281599 } as TCurrentUser;
  const other = { id: -1792281598 } as TCurrentUser;
  const ids = new Set<number>();
  const content = (title: string): QuestionnaireContent => ({ page_name: title, desc: '说明', tdk: '关键词', components: [
    { id: 'text', type: 'input', options: { title: '姓名' } },
    { id: 'radio', type: 'radio', options: { title: '选择', options: [{ id: 'yes', value: '是' }, { id: 'no', value: '否' }] } },
  ] });
  const answers = async (id: number) => (await service.getPublic(id)).components.map(c => ({ id: c.id, value: c.type === 'radio' ? 'yes' : '测试回答' }));
  async function create(title: string, publish = true) {
    const page = await service.create(user); ids.add(page.id);
    await service.saveDraft(page.id, content(title), user);
    if (publish) await service.publish(page.id, user);
    return page.id;
  }
  beforeAll(async () => {
    db = new DataSource({ type: 'mysql', host: process.env.MYSQL_HOST, port: Number(process.env.MYSQL_PORT),
      username: process.env.MYSQL_USER, password: process.env.MYSQL_PASSWORD, database: process.env.MYSQL_DATABASE,
      entities: [Page, Component, ComponentData], synchronize: false, timezone: 'Z' });
    await db.initialize(); service = new LowCodeService(db);
  });
  afterAll(async () => {
    jest.restoreAllMocks();
    if (db?.isInitialized) {
      for (const id of ids) {
        await db.manager.delete(Page, { id, account_id: user.id });
        expect(await db.manager.countBy(ComponentData, { page_id: id })).toBe(0);
        expect(await db.manager.countBy(Component, { page_id: id })).toBe(0);
      }
      expect(await db.manager.countBy(Page, { account_id: user.id })).toBe(0);
      await db.destroy();
    }
  });

  it('preserves new drafts, publications, components, answers and collection state when replaying the migration', async () => {
    const id = await create('迁移重放已发布内容');
    const draft = content('迁移重放独立草稿');
    draft.desc = '未发布的说明'; draft.tdk = '未发布的关键词';
    draft.components.reverse();
    await service.saveDraft(id, draft, user);
    const props = await answers(id);
    await service.postQuestionData({ visitorId: visitor('1'), page_id: id, props });
    const minute = Math.floor(Date.now() / 60000) * 60000;
    await service.updateRange(id, { starts_at: minute - 60000, ends_at: minute + 600000 }, user);
    await service.setStopped(id, true, user);
    const snapshot = async () => ({
      page: await db.manager.findOneByOrFail(Page, { id, account_id: user.id }),
      components: await db.manager.find(Component, { where: { page_id: id }, order: { id: 'ASC' } }),
      answers: await db.manager.find(ComponentData, { where: { page_id: id }, order: { id: 'ASC' } }),
      public: await service.getPublic(id),
    });
    const before = await snapshot();
    expect(before.page.draft).toEqual(draft);
    expect(before.page).toMatchObject({ published: true, stopped: true, starts_at: minute - 60000, ends_at: minute + 600000 });
    expect(before.public).toMatchObject({ page_name: '迁移重放已发布内容', collection_status: 'stopped' });
    expect(before.components).toHaveLength(2);
    expect(before.answers).toEqual([expect.objectContaining({ props })]);

    const statements = readFileSync(join(__dirname, '../migrations/2026-10-18-multi-questionnaire.sql'), 'utf8')
      .replace(/--[^\r\n]*/g, '').split(';').map(sql => sql.trim()).filter(Boolean);
    // SET variables and PREPARE/EXECUTE belong to the same MySQL connection.
    const runner = db.createQueryRunner();
    await runner.connect();
    try {
      for (const statement of statements) await runner.query(statement);
    } finally { await runner.release(); }
    expect(await snapshot()).toEqual(before);
  }, 20000);

  it('isolates drafts, stable public links and changed component identities, then freezes answered content', async () => {
    const a = await create('A', false), b = await create('B');
    await expect(service.getPublic(a)).rejects.toThrow('未发布');
    await expect(service.postQuestionData({ visitorId: visitor('2'), page_id: a, props: [] })).rejects.toThrow('未发布');
    await service.publish(a, user);
    const old = await service.getPublic(a);
    expect(old).not.toHaveProperty('account_id'); expect(old).not.toHaveProperty('draft'); expect(old).not.toHaveProperty('submissions');
    await service.saveDraft(a, content('A草稿'), user);
    expect((await service.getPublic(a)).page_name).toBe('A');
    const oldAnswers = await answers(a);
    await service.publish(a, user);
    expect((await service.getPublic(a)).id).toBe(a);
    await expect(service.postQuestionData({ visitorId: visitor('2'), page_id: a, props: oldAnswers })).rejects.toThrow('重新加载');
    const valid = await answers(a);
    await expect(service.postQuestionData({ visitorId: visitor('2'), page_id: a, props: valid.map(p => ({ ...p, value: 'unknown' })) })).rejects.toThrow('重新加载');
    await service.postQuestionData({ visitorId: visitor('2'), page_id: a, props: valid });
    await service.postQuestionData({ visitorId: visitor('3'), page_id: b, props: await answers(b) });
    await expect(service.saveDraft(a, content('覆盖'), user)).rejects.toThrow('已有 1 份答卷');
    await expect(service.publish(a, user)).rejects.toThrow('已有 1 份答卷');
    await expect(service.publish(a, other)).rejects.toThrow('无权访问');
    const copy = await service.copy(a, user, content('当前编辑内容')); ids.add(copy.id);
    expect(copy.draft.page_name).toBe('当前编辑内容');
    expect(copy.published).toBe(false);
    expect((await service.getPublic(a)).page_name).toBe('A草稿');
    await service.rename(a, 'A重命名', user);
    expect((await service.getPublic(a)).page_name).toBe('A重命名');
    expect((await service.getPublic(b)).page_name).toBe('B');
    expect(await db.manager.countBy(ComponentData, { page_id: a })).toBe(1);
  });

  it('uses UUIDs for identity, updates the same visitor, separates visitors and preserves legacy hashes', async () => {
    const id = await create('访客身份');
    const props = await answers(id);
    const legacyHash = 'a'.repeat(32);
    await db.manager.save(ComponentData, db.manager.create(ComponentData, { user: legacyHash, page_id: id, props }));

    expect(await service.isQuestionDataPosted(visitor('12'), id)).toBe(false);
    await expect(service.postQuestionData({ visitorId: 'invalid', page_id: id, props })).rejects.toThrow('访客 ID 无效');
    await expect(service.postQuestionData({ page_id: id, props } as any)).rejects.toThrow('访客 ID 无效');
    await service.postQuestionData({ visitorId: visitor('12'), page_id: id, props });
    // Choice answers must stay valid option IDs; only the text answer changes on resubmission.
    const updated = props.map(p => ({ ...p, value: p.value === 'yes' ? 'no' : '更新后的回答' }));
    await service.postQuestionData({ visitorId: visitor('12'), page_id: id, props: updated });
    await service.postQuestionData({ visitorId: visitor('13'), page_id: id, props });

    const records = await db.manager.find(ComponentData, { where: { page_id: id }, order: { id: 'ASC' } });
    expect(records).toHaveLength(3);
    expect(records.map(record => record.user)).toEqual([legacyHash, visitor('12'), visitor('13')]);
    expect(records[1].props).toEqual(updated);
    expect(await service.isQuestionDataPosted(visitor('12'), id)).toBe(true);
  });

  it('returns only the requested owner questionnaire statistics and its server title', async () => {
    const a = await create('统计 A'), b = await create('统计 B');
    const draft = await create('未发布', false);
    const aProps = await answers(a), bProps = (await answers(b)).map(p => ({ ...p, value: p.value === 'yes' ? 'no' : 'B 的回答' }));
    expect(await service.statistics(draft, user)).toEqual({ id: draft, page_name: '未发布', resultConfig: null,
      branching: null, components: [], submissions: [] });
    expect((await service.statistics(a, user)).submissions).toEqual([]);
    await service.postQuestionData({ visitorId: visitor('4'), page_id: a, props: aProps });
    await service.postQuestionData({ visitorId: visitor('5'), page_id: b, props: bProps });
    await service.rename(a, '统计 A 重命名', user);
    const aStats = await service.statistics(a, user), bStats = await service.statistics(b, user);
    expect(aStats.page_name).toBe('统计 A 重命名');
    expect(aStats.components.map(c => c.id)).toEqual(aProps.map(p => p.id));
    expect(aStats.submissions).toEqual([{ id: expect.any(Number), props: aProps }]);
    expect(bStats.page_name).toBe('统计 B');
    expect(bStats.components.map(c => c.id)).toEqual(bProps.map(p => p.id));
    expect(bStats.submissions).toEqual([{ id: expect.any(Number), props: bProps }]);
    expect(aStats).not.toHaveProperty('account_id');
    expect(aStats.submissions[0]).not.toHaveProperty('user');
    for (const id of [a, b, draft]) await expect(service.statistics(id, other)).rejects.toThrow('无权访问');
    for (const id of [0, -1, 1.5, Number.NaN]) await expect(service.statistics(id, user)).rejects.toThrow('问卷身份无效');
    await expect(service.statistics(2147483647, user)).rejects.toThrow('不存在');
    await service.remove(a, user);
    await expect(service.statistics(a, user)).rejects.toThrow('不存在');
    expect((await service.statistics(b, user)).submissions).toEqual(bStats.submissions);
  });

  it('enforces minute-based half-open times and persistent manual stop at submission time', async () => {
    const id = await create('时间');
    const props = await answers(id);
    await service.updateRange(id, { starts_at: 60000, ends_at: 120000 }, user);
    const now = jest.spyOn(Date, 'now').mockReturnValue(59999);
    try {
      expect((await service.getPublic(id)).collection_status).toBe('not_started');
      await expect(service.postQuestionData({ visitorId: visitor('6'), page_id: id, props })).rejects.toThrow('尚未开始');
      now.mockReturnValue(60000);
      await service.postQuestionData({ visitorId: visitor('6'), page_id: id, props });
      now.mockReturnValue(120000);
      await expect(service.postQuestionData({ visitorId: visitor('7'), page_id: id, props })).rejects.toThrow('已结束');
      await service.updateRange(id, { starts_at: 60000, ends_at: 180000 }, user);
      await service.setStopped(id, true, user);
      expect((await new LowCodeService(db).getPublic(id)).collection_status).toBe('stopped');
      await expect(service.postQuestionData({ visitorId: visitor('8'), page_id: id, props })).rejects.toThrow('已停止');
      await service.setStopped(id, false, user);
      expect((await service.getPublic(id)).collection_status).toBe('open');
      await service.postQuestionData({ visitorId: visitor('9'), page_id: id, props });
      expect(await db.manager.countBy(ComponentData, { page_id: id })).toBe(2);
    } finally { now.mockRestore(); }
  });

  // Hold the first operation after its real InnoDB SELECT FOR UPDATE succeeds.
  // Observe the second lock request before allowing the first transaction to commit.
  async function coordinate<T, U>(id: number, first: () => Promise<T>, second: () => Promise<U>) {
    let entered!: () => void, queued!: () => void, release!: () => void;
    const acquired = new Promise<void>(resolve => entered = resolve);
    const requested = new Promise<void>(resolve => queued = resolve);
    const gate = new Promise<void>(resolve => release = resolve);
    const original = EntityManager.prototype.findOne;
    let calls = 0;
    const spy = jest.spyOn(EntityManager.prototype, 'findOne').mockImplementation(async function (this: EntityManager, target: any, options: any) {
      const watched = target === Page && options?.where?.id === id && options?.lock?.mode === 'pessimistic_write';
      const ordinal = watched ? ++calls : 0;
      if (ordinal === 2) queued();
      const result = await original.call(this, target, options);
      if (ordinal === 1) { entered(); await gate; }
      return result;
    } as typeof original);
    try {
      const a = first();
      await acquired;
      const b = second();
      // Attach handlers immediately so an expected rejection is never unhandled.
      const result = Promise.allSettled([a, b]);
      await requested;
      release();
      return await result;
    } finally { release(); spy.mockRestore(); }
  }

  it('serializes first answer, republish and deletion with real row locks in both orders', async () => {
    const a = await create('首答卷先'), ap = await answers(a);
    const resultA = await coordinate(a, () => service.postQuestionData({ visitorId: visitor('10'), page_id: a, props: ap }), () => service.publish(a, user));
    expect(resultA[0].status).toBe('fulfilled'); expect(resultA[1]).toMatchObject({ status: 'rejected', reason: expect.objectContaining({ message: expect.stringContaining('已有 1 份答卷') }) });
    const b = await create('发布先'), bp = await answers(b);
    const resultB = await coordinate(b, () => service.publish(b, user), () => service.postQuestionData({ visitorId: visitor('10'), page_id: b, props: bp }));
    expect(resultB[0].status).toBe('fulfilled'); expect(resultB[1].status).toBe('rejected');
    expect(await db.manager.countBy(ComponentData, { page_id: b })).toBe(0);
    const c = await create('提交先删除后'), cp = await answers(c);
    const resultC = await coordinate(c, () => service.postQuestionData({ visitorId: visitor('10'), page_id: c, props: cp }), () => service.remove(c, user));
    expect(resultC.map(r => r.status)).toEqual(['fulfilled', 'fulfilled']);
    const d = await create('删除先提交后'), dp = await answers(d);
    const resultD = await coordinate(d, () => service.remove(d, user), () => service.postQuestionData({ visitorId: visitor('10'), page_id: d, props: dp }));
    expect(resultD.map(r => r.status)).toEqual(['fulfilled', 'rejected']);
    for (const id of [c, d]) {
      expect(await db.manager.countBy(ComponentData, { page_id: id })).toBe(0);
      await expect(service.getPublic(id)).rejects.toThrow('已删除');
      await expect(service.publish(id, user)).rejects.toThrow('不存在');
    }
    await expect(service.postQuestionData({ visitorId: visitor('11'), page_id: 2147483647, props: [] })).rejects.toThrow('不存在');
  }, 20000);
});
