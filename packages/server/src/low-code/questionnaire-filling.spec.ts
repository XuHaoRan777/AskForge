import 'reflect-metadata';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { groupQuestionnaireSteps, hasQuestionnaireValue, questionnaireValueField, QuestionnaireContent } from '@lowcode/share';
import { Page, Component, ComponentData } from './entities/low-code.eneity';
import { LowCodeService } from './low-code.service';
import { TCurrentUser } from '../utils/GetUserMessTool';

describe('LC-005 ordered steps', () => {
  it('AC-02 groups leading and intervening display content, retains the tail and handles display-only content', () => {
    const components = ['titleText', 'input', 'alert', 'split', 'radio', 'richText'].map((type, id) => ({ id: String(id), type, options: {} })) as QuestionnaireContent['components'];
    expect(groupQuestionnaireSteps(components).map(step => step.map(c => c.id))).toEqual([['0', '1'], ['2', '3', '4', '5']]);
    expect(groupQuestionnaireSteps(components.filter(c => !['input', 'radio'].includes(c.type)))).toEqual([]);
    expect(groupQuestionnaireSteps([])).toEqual([]);
  });
  it('AC-03 shares five default value fields and the existing non-empty rule', () => {
    expect(['input', 'textArea', 'radio', 'checkbox', 'select'].map(questionnaireValueField))
      .toEqual(['text', 'text', 'defaultRadio', 'defaultChecked', 'defaultSelected']);
    for (const v of ['', '  ', [], [''], undefined]) expect(hasQuestionnaireValue(v)).toBe(false);
    for (const v of ['测试', ['a'], ['a', 'b']]) expect(hasQuestionnaireValue(v)).toBe(true);
  });
});

const suite = process.env.MYSQL_HOST ? describe : describe.skip;
suite('LC-005 filling mode on existing development MySQL', () => {
  let db: DataSource;
  let service: LowCodeService;
  const owner = { id: -1794268800 } as TCurrentUser;
  const ids = new Set<number>();
  const content = (fillMode?: 'all' | 'step'): QuestionnaireContent => ({ page_name: 'LC-005 模式验收', desc: '模式测试', tdk: '',
    ...(fillMode === undefined ? {} : { fillMode }),
    components: [{ id: 'name', type: 'input', options: { title: '姓名', text: '默认回答' } },
      { id: 'choice', type: 'radio', options: { title: '选项', options: [{ id: 'yes', value: '是' }], defaultRadio: 'yes' } }] });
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
  it('AC-06 applies and replays the forward migration with an all default and no row changes', async () => {
    const before = await db.query('SELECT COUNT(*) AS count FROM page');
    const columns = await db.query("SHOW COLUMNS FROM page LIKE 'fill_mode'");
    console.info('LC-005 preflight', { pageRows: Number(before[0].count), fillModeColumnPresent: columns.length === 1 });
    const runner = db.createQueryRunner(); await runner.connect();
    try {
      const statements = readFileSync(join(__dirname, '../migrations/2026-11-09-questionnaire-fill-mode.sql'), 'utf8')
        .replace(/--[^\r\n]*/g, '').split(';').map(sql => sql.trim()).filter(Boolean);
      for (let replay = 0; replay < 2; replay++) for (const sql of statements) await runner.query(sql);
    } finally { await runner.release(); }
    expect(await db.query('SELECT COUNT(*) AS count FROM page')).toEqual(before);
    const [column] = await db.query("SHOW COLUMNS FROM page LIKE 'fill_mode'");
    expect(column).toMatchObject({ Type: 'varchar(4)', Null: 'NO', Default: 'all' });
    if (!columns.length) expect(Number((await db.query("SELECT COUNT(*) AS count FROM page WHERE fill_mode <> 'all'"))[0].count)).toBe(0);
  });
  it('AC-01/06 preserves save, reopen and copy, isolates unpublished mode, defaults old requests and rejects illegal modes atomically', async () => {
    const a = await service.create(owner); ids.add(a.id);
    await service.saveDraft(a.id, content('step'), owner);
    expect((await service.detail(a.id, owner)).draft).toEqual(content('step'));
    const copy = await service.copy(a.id, owner); ids.add(copy.id);
    expect(copy.draft.fillMode).toBe('step'); expect(copy.published).toBe(false);
    await service.publish(a.id, owner);
    expect((await service.getPublic(a.id)).fillMode).toBe('step');
    await service.saveDraft(a.id, content('all'), owner);
    const published = await service.getPublic(a.id);
    expect(published.fillMode).toBe('step');
    for (const invalid of ['invalid', null, 0, {}, []]) {
      const draft = { ...content('all'), fillMode: invalid } as QuestionnaireContent;
      await expect(service.saveDraft(a.id, draft, owner)).rejects.toThrow('填写模式无效');
      expect((await service.detail(a.id, owner)).draft).toEqual(content('all'));
      await db.manager.update(Page, a.id, { draft });
      await expect(service.publish(a.id, owner)).rejects.toThrow('填写模式无效');
      expect(await service.getPublic(a.id)).toEqual(published);
      expect((await service.detail(a.id, owner)).draft).toEqual(draft);
      await db.manager.update(Page, a.id, { draft: content('all') });
    }
    await service.publish(a.id, owner);
    expect((await service.getPublic(a.id)).fillMode).toBe('all');
    await service.saveDraft(a.id, content(), owner); await service.publish(a.id, owner);
    expect((await service.getPublic(a.id)).fillMode).toBe('all');
    const props = (await service.getPublic(a.id)).components.map(c => ({ id: c.id, value: c.type === 'radio' ? 'yes' : '回答' }));
    await service.postQuestionData({ visitorId: '00000000-0000-4000-8000-000000000005', page_id: a.id, props });
    expect(await service.isQuestionDataPosted('00000000-0000-4000-8000-000000000005', a.id)).toBe(true);
    expect(await db.manager.countBy(ComponentData, { page_id: a.id })).toBe(1);
  });
});
