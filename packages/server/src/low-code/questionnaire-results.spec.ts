import 'reflect-metadata';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { calculateQuestionnaireResult, questionnaireResultError, QuestionnaireContent, QuestionnaireResultConfig } from '@lowcode/share';
import { Page, Component, ComponentData } from './entities/low-code.eneity';
import { LowCodeService } from './low-code.service';
import { TCurrentUser } from '../utils/GetUserMessTool';

const content = (): QuestionnaireContent => ({ page_name: 'LC-006 结果验收', desc: '测试问卷', tdk: '', theme: { preset: 'ocean' }, components: [
  { id: 'r', type: 'radio', options: { title: '单选', options: [{ id: 'a', value: '同文案' }, { id: 'b', value: '同文案' }], defaultRadio: 'a' } },
  { id: 'c', type: 'checkbox', options: { title: '多选', options: [{ id: 'a', value: '甲' }, { id: 'b', value: '乙' }], defaultChecked: ['a'] } },
  { id: 's', type: 'select', options: { title: '下拉', options: [{ id: 'a', value: '选项' }], defaultSelected: 'a' } },
  { id: 't', type: 'input', options: { title: '文本', text: '默认回答' } },
], resultConfig: { enabled: true, optionScores: [
  { componentId: 'r', optionId: 'a', score: 10 }, { componentId: 'r', optionId: 'b', score: 0 },
  { componentId: 'c', optionId: 'a', score: 20 }, { componentId: 'c', optionId: 'b', score: 30 },
  { componentId: 's', optionId: 'a', score: 40 },
], rules: [
  { title: '十分', description: '端点', conditions: [{ kind: 'score', lineId: 'all', min: 10, max: 10 }] },
  { title: '高分结果', description: '继续保持', conditions: [{ kind: 'score', lineId: 'all', min: 70, max: 100 }] },
],
fallback: { title: '默认结果', description: '未命中区间' } } });

describe('LC-006 shared scoring', () => {
  it('AC-02/03/05 scores option IDs, zeros and deduplicated selections, inclusive endpoints and fallback', () => {
    const d = content(), cfg = d.resultConfig!;
    expect(questionnaireResultError(cfg, d.components, d.branching)).toBeUndefined();
    const result = (answers: Record<string, string | string[]>) => calculateQuestionnaireResult(cfg, d.components, answers);
    expect(result({ r: 'a', c: ['a', 'a', 'b'], s: 'a', t: '100' })).toMatchObject({ score: 100, title: '高分结果', description: '继续保持', matchedRuleIndex: 1 });
    expect(result({ r: 'a' })).toMatchObject({ score: 10, title: '十分', description: '端点', matchedRuleIndex: 0 });
    expect(result({ r: 'a', c: ['a'], s: 'a' })?.score).toBe(70);
    expect(result({ s: ['a'] })?.score).toBe(40);
    expect(result({ r: 'b' })).toMatchObject({ score: 0, title: '默认结果', description: '未命中区间', matchedRuleIndex: null });
    expect(result({ r: '同文案', c: ['missing'], s: 'missing' })?.score).toBe(0);
    expect(calculateQuestionnaireResult(undefined, d.components, {})).toBeNull();
    expect(calculateQuestionnaireResult({ ...cfg, enabled: false }, d.components, {})).toBeNull();
    const multi = d.components.map(c => c.id === 's' ? { ...c, options: { ...c.options, multiple: true } } : c);
    expect(calculateQuestionnaireResult(cfg, multi, { s: ['a', 'a'] })?.score).toBe(40);
  });
});

const suite = process.env.MYSQL_HOST ? describe : describe.skip;
suite('LC-006 results on existing development MySQL', () => {
  let db: DataSource, service: LowCodeService;
  const owner = { id: -1794268806 } as TCurrentUser;
  const ids = new Set<number>();
  beforeAll(async () => {
    db = new DataSource({ type: 'mysql', host: process.env.MYSQL_HOST, port: Number(process.env.MYSQL_PORT),
      username: process.env.MYSQL_USER, password: process.env.MYSQL_PASSWORD, database: process.env.MYSQL_DATABASE,
      entities: [Page, Component, ComponentData], synchronize: false, timezone: 'Z' });
    await db.initialize(); service = new LowCodeService(db);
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
  it('AC-06 applies the forward nullable JSON migration without changing existing row counts', async () => {
    const before = await db.query('SELECT COUNT(*) AS count FROM page');
    const columns = await db.query("SHOW COLUMNS FROM page LIKE 'result_config'");
    console.info('LC-006 preflight', { pageRows: Number(before[0].count), resultConfigColumnPresent: columns.length === 1 });
    const runner = db.createQueryRunner(); await runner.connect();
    try {
      const statements = readFileSync(join(__dirname, '../migrations/2026-11-09-questionnaire-results.sql'), 'utf8')
        .replace(/--[^\r\n]*/g, '').split(';').map(sql => sql.trim()).filter(Boolean);
      for (const sql of statements) await runner.query(sql);
    } finally { await runner.release(); }
    expect(await db.query('SELECT COUNT(*) AS count FROM page')).toEqual(before);
    expect((await db.query("SHOW COLUMNS FROM page LIKE 'result_config'"))[0]).toMatchObject({ Type: 'json', Null: 'YES', Default: null });
    if (!columns.length) expect(Number((await db.query('SELECT COUNT(*) AS count FROM page WHERE result_config IS NOT NULL'))[0].count)).toBe(0);
  });
  it('AC-09 converts draft and published configs in order, removes stale scores, and replays safely', async () => {
    const legacyConfig = {
      enabled: true,
      optionScores: [
        { componentId: 'draft-choice', optionId: 'keep', score: 2 },
        { componentId: 'deleted-choice', optionId: 'gone', score: 5 },
      ],
      ranges: [
        { min: 5, max: 9, title: '先显示的高分', description: '顺序保留' },
        { min: 0, max: 4, title: '后显示的低分', description: '名称保留' },
      ],
      fallback: { title: '默认', description: '不变' },
    };
    const page = await db.manager.save(Page, db.manager.create(Page, { account_id: owner.id, page_name: 'LC-012 迁移',
      desc: '', tdk: '', components: [], created_at: Date.now(), updated_at: Date.now(),
      draft: { page_name: 'LC-012 迁移', desc: '', tdk: '', components: [
        { id: 'draft-choice', type: 'radio', options: { options: [{ id: 'keep', value: '保留' }] } },
      ], resultConfig: legacyConfig } as unknown as QuestionnaireContent,
      result_config: legacyConfig as unknown as QuestionnaireResultConfig }));
    ids.add(page.id);
    const publishedComponent = await db.manager.save(Component, db.manager.create(Component, { page_id: page.id,
      account_id: owner.id, type: 'radio', options: { options: [{ id: 'keep', value: '保留' }] } }));
    await db.manager.update(Page, page.id, { components: [String(publishedComponent.id)] });
    const publishedLegacyConfig = { ...legacyConfig, optionScores: [
      { componentId: String(publishedComponent.id), optionId: 'keep', score: 2 },
      { componentId: String(publishedComponent.id + 1), optionId: 'gone', score: 5 },
    ] };
    await db.manager.update(Page, page.id, { result_config: publishedLegacyConfig as unknown as QuestionnaireResultConfig });

    const before = await db.query('SELECT COUNT(*) AS count FROM page');
    const runner = db.createQueryRunner(); await runner.connect();
    await runner.startTransaction();
    try {
      const statements = readFileSync(join(__dirname, '../migrations/2026-11-16-questionnaire-rules.sql'), 'utf8')
        .replace(/--[^\r\n]*/g, '').split(';').map(sql => sql.trim()).filter(Boolean);
      for (let replay = 0; replay < 2; replay++) for (const sql of statements) await runner.query(sql);
      expect(await runner.query('SELECT COUNT(*) AS count FROM page')).toEqual(before);
      const converted = await runner.manager.findOneByOrFail(Page, { id: page.id });
      expect(converted.draft?.resultConfig).toEqual({ enabled: true,
        optionScores: [{ componentId: 'draft-choice', optionId: 'keep', score: 2 }],
        rules: [
          { title: '先显示的高分', description: '顺序保留', conditions: [{ kind: 'score', lineId: 'all', min: 5, max: 9 }] },
          { title: '后显示的低分', description: '名称保留', conditions: [{ kind: 'score', lineId: 'all', min: 0, max: 4 }] },
        ], fallback: legacyConfig.fallback });
      expect(converted.result_config).toEqual({ enabled: true,
        optionScores: [{ componentId: String(publishedComponent.id), optionId: 'keep', score: 2 }],
        rules: [
          { title: '先显示的高分', description: '顺序保留', conditions: [{ kind: 'score', lineId: 'all', min: 5, max: 9 }] },
          { title: '后显示的低分', description: '名称保留', conditions: [{ kind: 'score', lineId: 'all', min: 0, max: 4 }] },
        ], fallback: legacyConfig.fallback });
    } finally {
      if (runner.isTransactionActive) await runner.rollbackTransaction();
      await runner.release();
    }
  });
  it('AC-01/02/03 preserves rules in drafts and rejects invalid saves/publications without changing stored content', async () => {
    const page = await service.create(owner); ids.add(page.id);
    const draft = content();
    await service.saveDraft(page.id, draft, owner);
    expect((await service.detail(page.id, owner)).draft).toEqual(draft);
    await service.publish(page.id, owner);
    const published = await service.getPublic(page.id);
    const cfg = draft.resultConfig!;
    const invalid: unknown[] = [null, [], { ...cfg, extra: true }, { ...cfg, enabled: 'yes' },
      { ...cfg, fallback: { title: ' ', description: '' } },
      ...[-1, 101, 0.5, '10', null].map(score => ({ ...cfg, optionScores: [{ ...cfg.optionScores[0], score }] })),
      { ...cfg, optionScores: [cfg.optionScores[0], cfg.optionScores[0]] },
      { ...cfg, optionScores: [{ componentId: 'deleted', optionId: 'a', score: 1 }] },
      { ...cfg, optionScores: [{ componentId: 'r', optionId: 'deleted', score: 1 }] },
      { ...cfg, optionScores: [{ componentId: 't', optionId: 'a', score: 1 }] },
      ...[{ min: 10, max: 9 }, { min: -1, max: 10 }, { min: 0, max: 1.1 }, { lineId: 'missing' }]
        .map(range => ({ ...cfg, rules: [{ title: '无效范围', conditions: [{ kind: 'score', lineId: 'all', min: 0, max: 1, ...range }] }] })),
      { ...cfg, rules: [{ title: '空条件', conditions: [] }] },
      { ...cfg, rules: [{ title: '失效引用', conditions: [{ kind: 'option', componentId: 'deleted', optionId: 'a' }] }] },
      { ...cfg, rules: Array.from({ length: 21 }, (_, index) => ({ title: `规则${index}`, conditions: [{ kind: 'score', lineId: 'all', min: index, max: index }] })) },
    ];
    for (const resultConfig of invalid) {
      const bad = { ...draft, resultConfig } as QuestionnaireContent;
      expect(questionnaireResultError(resultConfig, draft.components, draft.branching)).toBeTruthy();
      await expect(service.saveDraft(page.id, bad, owner)).rejects.toThrow();
      expect((await service.detail(page.id, owner)).draft).toEqual(draft);
      await db.manager.update(Page, page.id, { draft: bad });
      await expect(service.publish(page.id, owner)).rejects.toThrow();
      expect((await service.detail(page.id, owner)).draft).toEqual(bad);
      expect(await service.getPublic(page.id)).toEqual(published);
      await db.manager.update(Page, page.id, { draft });
    }
    const deletedQuestion = { ...draft, components: draft.components.filter(c => c.id !== 'r') };
    await expect(service.saveDraft(page.id, deletedQuestion, owner)).rejects.toThrow('已删除');
    const deletedOption = content(); deletedOption.components[0].options.options.pop();
    await expect(service.saveDraft(page.id, deletedOption, owner)).rejects.toThrow('已删除');
    const disabled = { ...draft, resultConfig: { ...cfg, enabled: false } };
    await service.saveDraft(page.id, disabled, owner); await service.publish(page.id, owner);
    expect((await service.detail(page.id, owner)).draft).toEqual(disabled);
    expect((await service.statistics(page.id, owner)).resultConfig?.enabled).toBe(false);
    const absent = content(); delete absent.resultConfig;
    await service.saveDraft(page.id, absent, owner); await service.publish(page.id, owner);
    expect((await service.statistics(page.id, owner)).resultConfig).toBeNull();
  });
  it('AC-04/05/06 keeps scoring through copy/republish and isolates public rules and submitted content', async () => {
    const page = await service.create(owner); ids.add(page.id);
    const draft = content(); await service.saveDraft(page.id, draft, owner);
    const copy = await service.copy(page.id, owner); ids.add(copy.id);
    expect(copy.draft.components.every(c => !draft.components.some(original => original.id === c.id))).toBe(true);
    expect(questionnaireResultError(copy.draft.resultConfig, copy.draft.components, copy.draft.branching)).toBeUndefined();
    const answersFor = (components: { id: string | number; type: string }[]) => Object.fromEntries(components.map(c =>
      [c.id, c.type === 'checkbox' ? ['a'] : c.type === 'input' ? '回答' : 'a']));
    const expected = { score: 70, title: '高分结果', description: '继续保持', matchedRuleIndex: 1 };
    expect(calculateQuestionnaireResult(copy.draft.resultConfig, copy.draft.components, answersFor(copy.draft.components))).toMatchObject(expected);
    for (const id of [page.id, copy.id]) {
      await service.publish(id, owner);
      const first = await service.getPublic(id);
      expect(first).not.toHaveProperty('resultConfig');
      const publishedRules = (await service.statistics(id, owner)).resultConfig!;
      expect(calculateQuestionnaireResult(publishedRules, first.components, answersFor(first.components))).toMatchObject(expected);
      expect(publishedRules.optionScores.every(r => first.componentIds.includes(r.componentId))).toBe(true);
      await service.publish(id, owner);
      const publicPage = await service.getPublic(id);
      expect(publicPage.componentIds.every(c => !first.componentIds.includes(c))).toBe(true);
      const republishedRules = (await service.statistics(id, owner)).resultConfig!;
      expect(calculateQuestionnaireResult(republishedRules, publicPage.components, answersFor(publicPage.components))).toMatchObject(expected);
      expect(Object.keys(publicPage).sort()).toEqual(['id', 'page_name', 'desc', 'tdk', 'theme', 'fillMode', 'branching',
        'starts_at', 'ends_at', 'collection_status', 'componentIds', 'components'].sort());
      expect(publicPage.components.every(c => Object.keys(c).sort().join() === ['id', 'options', 'type'].sort().join())).toBe(true);
      const updated = (await service.detail(id, owner)).draft;
      updated.resultConfig!.optionScores[0].score = 99;
      await service.saveDraft(id, updated, owner);
      expect(await service.getPublic(id)).toEqual(publicPage);
      expect((await service.statistics(id, owner)).resultConfig).toEqual(republishedRules);
      const answers = answersFor(publicPage.components);
      const request = { page_id: id, props: publicPage.components.map(c => ({ id: c.id, value: answers[c.id] })) };
      await service.setStopped(id, true, owner);
      await expect(service.postQuestionData({ ...request, visitorId: '00000000-0000-4000-8000-000000000007' })).rejects.toThrow('已停止');
      expect(await db.manager.countBy(ComponentData, { page_id: id })).toBe(0);
      await service.setStopped(id, false, owner);
      const response = await service.postQuestionData({ ...request, visitorId: '00000000-0000-4000-8000-000000000007' });
      expect(response).toEqual({ data: true, msg: '提交成功！感谢您的参与！' });
      expect(response).not.toHaveProperty('score');
      expect(response).not.toHaveProperty('resultConfig');
      expect(await service.isQuestionDataPosted('00000000-0000-4000-8000-000000000007', id)).toBe(true);
      expect(await db.manager.countBy(ComponentData, { page_id: id })).toBe(1);
      const before = await service.detail(id, owner);
      await expect(service.saveDraft(id, draft, owner)).rejects.toThrow('已有');
      await expect(service.publish(id, owner)).rejects.toThrow('已有');
      expect(await service.detail(id, owner)).toEqual(before);
      expect(await service.getPublic(id)).toEqual(publicPage);
    }
  });
  it('AC-02/08 remaps option and line conditions across copy and publication', async () => {
    const draft: QuestionnaireContent = {
      page_name: 'LC-012 线计分', desc: '', tdk: '',
      branching: { lines: [
        { id: 'main', name: '主线', onFinish: 'return' },
        { id: 'followup', name: '补充', onFinish: 'return' },
      ] },
      components: [
        { id: 'entry', type: 'radio', options: { options: [{ id: 'go', value: '进入支线', nextLine: 'followup' }] } },
        { id: 'followup-choice', type: 'radio', options: { lineId: 'followup', options: [{ id: 'yes', value: '是' }] } },
      ],
      resultConfig: { enabled: true, optionScores: [{ componentId: 'followup-choice', optionId: 'yes', score: 5 }],
        rules: [{ title: '支线结果', conditions: [
          { kind: 'option', componentId: 'followup-choice', optionId: 'yes' },
          { kind: 'score', lineId: 'followup', min: 5, max: 5 },
        ] }], fallback: { title: '默认' } },
    };
    const page = await service.create(owner); ids.add(page.id);
    await service.saveDraft(page.id, draft, owner);
    const copy = await service.copy(page.id, owner); ids.add(copy.id);
    const copiedLine = copy.draft.branching!.lines[1].id;
    expect(copy.draft.resultConfig!.rules[0].conditions).toEqual([
      { kind: 'option', componentId: copy.draft.components[1].id, optionId: 'yes' },
      { kind: 'score', lineId: copiedLine, min: 5, max: 5 },
    ]);

    await service.publish(copy.id, owner);
    const published = await service.getPublic(copy.id);
    const statistics = await service.statistics(copy.id, owner);
    const publishedLine = statistics.branching!.lines[1].id;
    expect(statistics.resultConfig!.rules[0].conditions).toEqual([
      { kind: 'option', componentId: String(published.components[1].id), optionId: 'yes' },
      { kind: 'score', lineId: publishedLine, min: 5, max: 5 },
    ]);
    expect(calculateQuestionnaireResult(statistics.resultConfig, published.components,
      { [published.components[0].id]: 'go', [published.components[1].id]: 'yes' }, statistics.branching!))
      .toMatchObject({ title: '支线结果', score: 5, matchedRuleIndex: 0,
        lineScores: { [publishedLine]: 5, all: 5 } });
  });

  it('AC-02/08 keeps implicit main-line score conditions usable across copy and publication', async () => {
    const draft: QuestionnaireContent = {
      page_name: 'LC-012 主线计分', desc: '', tdk: '',
      components: [
        { id: 'choice', type: 'radio', options: { options: [{ id: 'yes', value: '是' }] } },
      ],
      resultConfig: {
        enabled: true,
        optionScores: [{ componentId: 'choice', optionId: 'yes', score: 8 }],
        rules: [{ title: '主线结果', conditions: [{ kind: 'score', lineId: 'main', min: 8, max: 8 }] }],
        fallback: { title: '默认' },
      },
    };
    const page = await service.create(owner); ids.add(page.id);
    await service.saveDraft(page.id, draft, owner);
    const copy = await service.copy(page.id, owner); ids.add(copy.id);
    expect(copy.draft.resultConfig!.rules[0].conditions).toEqual([
      { kind: 'score', lineId: 'main', min: 8, max: 8 },
    ]);

    await service.publish(copy.id, owner);
    const published = await service.getPublic(copy.id);
    const statistics = await service.statistics(copy.id, owner);
    expect(statistics.resultConfig!.rules[0].conditions).toEqual([
      { kind: 'score', lineId: 'main', min: 8, max: 8 },
    ]);
    expect(calculateQuestionnaireResult(statistics.resultConfig, published.components,
      { [String(published.components[0].id)]: 'yes' }, statistics.branching ?? undefined))
      .toMatchObject({ title: '主线结果', score: 8, matchedRuleIndex: 0, lineScores: { main: 8, all: 8 } });
  });
});
