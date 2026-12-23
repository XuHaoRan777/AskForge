import 'reflect-metadata';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { QuestionnaireContent } from '@lowcode/share';
import { Page, Component, ComponentData } from './entities/low-code.eneity';
import { LowCodeService } from './low-code.service';
import { TCurrentUser } from '../utils/GetUserMessTool';

const suite = process.env.MYSQL_HOST ? describe : describe.skip;
suite('LC-011 branching snapshots on existing development MySQL', () => {
  let db: DataSource;
  let service: LowCodeService;
  const owner = { id: -1794700811 } as TCurrentUser;
  const ids = new Set<number>();
  const content = (): QuestionnaireContent => ({
    page_name: 'LC-011 分支快照验收', desc: '迁移与快照测试', tdk: '',
    branching: { lines: [
      { id: 'main', name: '主线', onFinish: 'return' },
      { id: 'branch', name: '补充', onFinish: 'return' },
    ] },
    components: [
      { id: 'choice', type: 'radio', options: { title: '是否补充', options: [
        { id: 'yes', value: '是', nextLine: 'branch' },
        { id: 'no', value: '否' },
      ] } },
      { id: 'main-input', type: 'input', options: { title: '主线题' } },
      { id: 'branch-input', type: 'input', options: { title: '补充题', lineId: 'branch' } },
    ],
  });
  beforeAll(async () => {
    db = new DataSource({ type: 'mysql', host: process.env.MYSQL_HOST, port: Number(process.env.MYSQL_PORT),
      username: process.env.MYSQL_USER, password: process.env.MYSQL_PASSWORD, database: process.env.MYSQL_DATABASE,
      entities: [Page, Component, ComponentData], synchronize: false, timezone: 'Z' });
    await db.initialize();
    service = new LowCodeService(db);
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

  it('AC-08 applies and replays the nullable JSON migration, preserving legacy rows', async () => {
    const legacy = await db.query('INSERT INTO page (account_id, page_name, components, tdk, `desc`) VALUES (?, ?, ?, ?, ?)',
      [owner.id, 'LC-011 迁移前旧行', '', '', '']);
    ids.add(Number(legacy.insertId));
    const before = await db.query('SELECT COUNT(*) AS count FROM page');
    const columns = await db.query("SHOW COLUMNS FROM page LIKE 'branching'");
    const runner = db.createQueryRunner();
    await runner.connect();
    try {
      const statements = readFileSync(join(__dirname, '../migrations/2026-11-15-questionnaire-branching.sql'), 'utf8')
        .replace(/--[^\r\n]*/g, '').split(';').map(sql => sql.trim()).filter(Boolean);
      for (let replay = 0; replay < 2; replay++) for (const sql of statements) await runner.query(sql);
    } finally { await runner.release(); }
    expect(await db.query('SELECT COUNT(*) AS count FROM page')).toEqual(before);
    expect(await db.query("SELECT DATA_TYPE, IS_NULLABLE FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'page' AND column_name = 'branching'"))
      .toEqual([{ DATA_TYPE: 'json', IS_NULLABLE: 'YES' }]);
    expect(await db.query('SELECT branching FROM page WHERE id = ?', [legacy.insertId])).toEqual([{ branching: null }]);
    if (!columns.length) expect(Number((await db.query('SELECT COUNT(*) AS count FROM page WHERE branching IS NOT NULL'))[0].count)).toBe(0);
  });

  it('AC-08 saves, copies and publishes mapped branches without leaking later draft edits', async () => {
    const page = await service.create(owner); ids.add(page.id);
    const draft = content();
    await service.saveDraft(page.id, draft, owner);
    expect((await service.detail(page.id, owner)).draft).toEqual(draft);
    expect((await db.manager.findOneByOrFail(Page, { id: page.id })).branching).toBeNull();

    const copy = await service.copy(page.id, owner); ids.add(copy.id);
    expect(copy.draft.branching!.lines.map(line => line.id)).not.toEqual(['main', 'branch']);
    const copiedBranch = copy.draft.branching!.lines[1].id;
    expect(copy.draft.components[0].options.options[0].nextLine).toBe(copiedBranch);
    expect(copy.draft.components[2].options.lineId).toBe(copiedBranch);
    expect(copy.draft.components.map(component => component.id)).not.toEqual(draft.components.map(component => component.id));

    await service.publish(page.id, owner);
    const published = await service.getPublic(page.id);
    const publishedBranch = published.branching!.lines[1].id;
    expect(published.components[0].options.options[0].nextLine).toBe(publishedBranch);
    expect(published.components[2].options.lineId).toBe(publishedBranch);
    expect(publishedBranch).not.toBe('branch');
    const changed = content();
    changed.branching!.lines[1].name = '尚未发布的修改';
    await service.saveDraft(page.id, changed, owner);
    expect((await service.detail(page.id, owner)).draft.branching!.lines[1].name).toBe('尚未发布的修改');
    expect(await service.getPublic(page.id)).toEqual(published);
  });
});
