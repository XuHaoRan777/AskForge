import 'reflect-metadata';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { QuestionnaireContent, resolveQuestionnaireLifecyclePages, resolveQuestionnaireTheme } from '@lowcode/share';
import { Component, ComponentData, Page } from './entities/low-code.eneity';
import { LowCodeService } from './low-code.service';
import { TCurrentUser } from '../utils/GetUserMessTool';

const suite = process.env.MYSQL_HOST ? describe : describe.skip;
suite('LC-004 themes on existing development MySQL', () => {
  let db: DataSource;
  let service: LowCodeService;
  const owner = { id: -1794182400 } as TCurrentUser;
  const other = { id: -1794182401 } as TCurrentUser;
  const ids = new Set<number>();
  const content = (preset: 'default' | 'ocean' | 'warm'): QuestionnaireContent => ({
    page_name: 'LC-004 主题验收', desc: '说明', tdk: '',
    theme: { preset, logoUrl: 'https://example.com/logo.png', coverUrl: 'https://example.com/cover.png', welcomeText: '欢迎参与',
      welcomePage: { enabled: true, layout: 'cover', buttonText: '进入问卷' },
      endPage: { enabled: true, layout: 'card', thankYouText: '提交后感谢语' } },
    components: [{ id: 'name', type: 'input', options: { title: '姓名', text: '' } }],
  });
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
  it('AC-05 applies the forward migration without changing existing rows and can replay it', async () => {
    const before = await db.query('SELECT COUNT(*) AS count FROM page');
    const columns = await db.query("SELECT DATA_TYPE, IS_NULLABLE FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'page' AND column_name = 'theme'");
    console.info('LC-004 preflight', { pageRows: Number(before[0].count), themeColumnPresent: columns.length === 1 });
    const runner = db.createQueryRunner();
    await runner.connect();
    try {
      const statements = readFileSync(join(__dirname, '../migrations/2026-11-09-questionnaire-theme.sql'), 'utf8')
        .replace(/--[^\r\n]*/g, '').split(';').map(sql => sql.trim()).filter(Boolean);
      for (let replay = 0; replay < 2; replay++) for (const statement of statements) await runner.query(statement);
    } finally { await runner.release(); }
    expect(await db.query('SELECT COUNT(*) AS count FROM page')).toEqual(before);
    expect(await db.query("SELECT DATA_TYPE, IS_NULLABLE FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'page' AND column_name = 'theme'"))
      .toEqual([{ DATA_TYPE: 'json', IS_NULLABLE: 'YES' }]);
    if (!columns.length) expect(Number((await db.query('SELECT COUNT(*) AS count FROM page WHERE theme IS NOT NULL'))[0].count)).toBe(0);
  });
  it('AC-01/02 preserves all theme fields on save, reopen, copy and publish for three presets', async () => {
    for (const preset of ['default', 'ocean', 'warm'] as const) {
      const a = await service.create(owner); ids.add(a.id);
      const draft = content(preset);
      await service.saveDraft(a.id, draft, owner);
      expect((await service.detail(a.id, owner)).draft).toEqual(draft);
      expect((await service.detail(a.id, owner)).draft.theme?.welcomePage).toEqual(draft.theme?.welcomePage);
      expect((await service.detail(a.id, owner)).draft.theme?.endPage).toEqual(draft.theme?.endPage);
      expect((await db.manager.findOneByOrFail(Page, { id: a.id })).theme).toBeNull();
      const copy = await service.copy(a.id, owner); ids.add(copy.id);
      expect(copy.draft.theme).toEqual(draft.theme);
      expect(copy.draft.components[0].options).toEqual(draft.components[0].options);
      expect(copy.draft.components[0].id).not.toEqual(draft.components[0].id);
      await service.publish(a.id, owner);
      expect((await service.getPublic(a.id)).theme).toEqual(draft.theme);
      expect((await service.getPublic(a.id)).theme?.welcomePage).toEqual(draft.theme?.welcomePage);
      expect((await service.getPublic(a.id)).theme?.endPage).toEqual(draft.theme?.endPage);
      expect((await service.detail(copy.id, owner)).draft.theme).toEqual(draft.theme);
    }
  });
  it('AC-03 reads legacy themes and resolves their existing brand material as a welcome page', async () => {
    const a = await service.create(owner); ids.add(a.id);
    const legacy: QuestionnaireContent = { ...content('ocean'), theme: {
      preset: 'ocean', logoUrl: 'https://example.com/legacy-logo.png', welcomeText: '旧版欢迎语',
    } };
    await service.saveDraft(a.id, legacy, owner);
    expect((await service.detail(a.id, owner)).draft.theme).toEqual(legacy.theme);
    expect(resolveQuestionnaireLifecyclePages((await service.detail(a.id, owner)).draft.theme)).toMatchObject({
      welcomePage: { enabled: true }, endPage: { enabled: false },
    });
    const copy = await service.copy(a.id, owner); ids.add(copy.id);
    expect(copy.draft.theme).toEqual(legacy.theme);
    await service.publish(a.id, owner);
    expect((await service.getPublic(a.id)).theme).toEqual(legacy.theme);
    expect(resolveQuestionnaireLifecyclePages((await service.getPublic(a.id)).theme)).toMatchObject({
      welcomePage: { enabled: true }, endPage: { enabled: false },
    });
  });
  it('AC-04/05 rejects invalid saved/published themes, isolates owners and snapshots, and protects answered pages', async () => {
    const a = await service.create(owner); ids.add(a.id);
    const b = await service.create(owner); ids.add(b.id);
    await service.saveDraft(a.id, content('ocean'), owner);
    await service.publish(a.id, owner);
    await service.saveDraft(a.id, content('warm'), owner);
    expect((await service.getPublic(a.id)).theme?.preset).toBe('ocean');
    expect((await service.detail(b.id, owner)).draft.theme).toBeUndefined();
    expect(resolveQuestionnaireTheme((await db.manager.findOneByOrFail(Page, { id: b.id })).theme).theme.preset).toBe('ocean');
    for (const invalid of [{ preset: 'invalid' }, { preset: 'ocean', logoUrl: 4 }, { preset: 'warm', coverUrl: [] },
      { preset: 'default', welcomeText: false }, { preset: 'default', welcomePage: { enabled: 'true', layout: 'centered' } },
      { preset: 'default', welcomePage: { enabled: true, layout: 'split' } },
      { preset: 'default', endPage: { enabled: true, layout: 'card', thankYouText: 7 } },
      { preset: 'default', endPage: { enabled: true, layout: 'card', extra: 'x' } }, null]) {
      const draft = { ...content('warm'), theme: invalid } as unknown as QuestionnaireContent;
      await expect(service.saveDraft(a.id, draft, owner)).rejects.toThrow('主题配置无效');
      expect((await service.detail(a.id, owner)).draft).toEqual(content('warm'));
      // A historically invalid draft must be rejected before touching the published snapshot.
      await db.manager.update(Page, a.id, { draft });
      await expect(service.publish(a.id, owner)).rejects.toThrow('主题配置无效');
      expect((await service.detail(a.id, owner)).draft).toEqual(draft);
      expect((await service.getPublic(a.id)).theme?.preset).toBe('ocean');
      await db.manager.update(Page, a.id, { draft: content('warm') });
    }
    await expect(service.saveDraft(a.id, content('default'), other)).rejects.toThrow('无权访问');
    await expect(service.publish(a.id, other)).rejects.toThrow('无权访问');
    await expect(service.copy(a.id, other)).rejects.toThrow('无权访问');
    await service.publish(b.id, owner);
    expect((await service.getPublic(b.id)).theme).toBeNull();
    const published = await service.getPublic(a.id);
    await service.postQuestionData({ visitorId: '00000000-0000-4000-8000-000000000008', page_id: a.id, props: [{ id: published.components[0].id, value: '测试' }] });
    await expect(service.saveDraft(a.id, content('default'), owner)).rejects.toThrow('已有 1 份答卷');
    await expect(service.publish(a.id, owner)).rejects.toThrow('已有 1 份答卷');
    expect((await service.getPublic(a.id)).theme?.preset).toBe('ocean');
  });
});
