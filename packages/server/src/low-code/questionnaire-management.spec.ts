import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { Component, ComponentData, Page } from './entities/low-code.eneity';
import { QuestionnaireManagement } from './questionnaire-management';
import { LowCodeService } from './low-code.service';
import { TCurrentUser } from '../utils/GetUserMessTool';
import { QuestionnaireContent } from '@lowcode/share';

export const testContent = (name: string): QuestionnaireContent => ({
  page_name: name, desc: `${name}描述`, tdk: `${name}关键词`,
  components: [{ id: 'draft-input', type: 'input', options: { title: name, text: '' } },
    { id: 'draft-image', type: 'image', options: { url: 'https://example.com/shared.png' } }],
});

describe('collection rules without services', () => {
  const service = new QuestionnaireManagement({} as DataSource);
  it('uses a half-open interval and manual stop takes priority', () => {
    const page = Object.assign(new Page(), { published: true, starts_at: 60000, ends_at: 120000 });
    expect(service.collectionStatus(page, 59999)).toBe('not_started');
    expect(service.collectionStatus(page, 60000)).toBe('open');
    expect(service.collectionStatus(page, 120000)).toBe('expired');
    page.stopped = true;
    expect(service.collectionStatus(page, 60000)).toBe('stopped');
  });
});

const databaseSuite = process.env.MYSQL_HOST ? describe : describe.skip;
databaseSuite('questionnaire management on the existing development MySQL', () => {
  let db: DataSource;
  let service: LowCodeService;
  const owner = { id: -1792281600 } as TCurrentUser;
  const other = { id: -1792281601 } as TCurrentUser;
  const ids = new Set<number>();
  beforeAll(async () => {
    db = new DataSource({ type: 'mysql', host: process.env.MYSQL_HOST, port: Number(process.env.MYSQL_PORT),
      username: process.env.MYSQL_USER, password: process.env.MYSQL_PASSWORD, database: process.env.MYSQL_DATABASE,
      entities: [Page, Component, ComponentData], synchronize: false, timezone: 'Z' });
    await db.initialize();
    service = new LowCodeService(db);
  });
  afterAll(async () => {
    if (db?.isInitialized) {
      for (const id of ids) {
        await db.manager.delete(Page, { id, account_id: owner.id });
        expect(await db.manager.countBy(Component, { page_id: id })).toBe(0);
        expect(await db.manager.countBy(ComponentData, { page_id: id })).toBe(0);
      }
      expect(await db.manager.countBy(Page, { account_id: owner.id })).toBe(0);
      await db.destroy();
    }
  });
  it('copies the complete saved draft with fresh identities and no publication, answers or collection settings', async () => {
    const source = await service.create(owner); ids.add(source.id);
    await service.saveDraft(source.id, testContent('旧发布内容'), owner);
    await service.publish(source.id, owner);
    const saved: QuestionnaireContent = {
      page_name: '复制源标题', desc: '复制源完整描述', tdk: '复制,源,关键词',
      components: [
        { id: 'video', type: 'video', options: { src: 'https://example.com/shared.mp4', poster: 'https://example.com/poster.png', autoPlay: false, loop: true, muted: true, startTime: 7 } },
        { id: 'image', type: 'image', options: { id: 'image', url: 'https://example.com/shared.png', name: '已有图片', height: 260, fit: 'contain', handleClicked: 'none' } },
        { id: 'input', type: 'input', options: { title: '最后一个组件', text: '', placeholder: '配置也应保留' } },
      ],
    };
    await service.saveDraft(source.id, saved, owner);
    const published = await service.getPublic(source.id);
    await service.postQuestionData({ visitorId: '00000000-0000-4000-8000-000000000006', page_id: source.id,
      props: published.components.filter(c => c.type === 'input').map(c => ({ id: c.id, value: '源问卷答卷' })) });
    await service.updateRange(source.id, { starts_at: 60000, ends_at: 120000 }, owner);
    await service.setStopped(source.id, true, owner);
    const sourceBefore = await service.detail(source.id, owner);
    expect(sourceBefore).toMatchObject({ published: true, stopped: true, starts_at: 60000, ends_at: 120000 });
    expect(await service.editCheck(source.id, owner)).toEqual({ count: 1 });

    const copy = await service.copy(source.id, owner); ids.add(copy.id);
    expect(copy.id).not.toBe(source.id);
    expect(copy).toMatchObject({ page_name: saved.page_name, published: false, stopped: false,
      starts_at: null, ends_at: null, collection_status: 'unpublished' });
    const copiedIds = copy.draft.components.map(c => c.id);
    expect(new Set(copiedIds).size).toBe(saved.components.length);
    expect(copiedIds.every(id => !saved.components.some(c => c.id === id))).toBe(true);
    expect(copy.draft).toEqual({ ...saved, components: saved.components.map((c, index) => ({
      ...c, id: copiedIds[index], options: { ...c.options, ...('id' in c.options ? { id: copiedIds[index] } : {}) },
    })) });
    expect((await service.detail(copy.id, owner)).draft).toEqual(copy.draft);
    expect(await service.editCheck(copy.id, owner)).toEqual({ count: 0 });
    expect(await db.manager.countBy(Component, { page_id: copy.id })).toBe(0);
    await expect(service.getPublic(copy.id)).rejects.toThrow('未发布');

    const edited = { ...copy.draft, page_name: '独立副本标题', desc: '副本描述', tdk: '副本关键词',
      components: copy.draft.components.slice().reverse().map(c => ({ ...c, options: { ...c.options, title: '副本配置' } })) };
    await service.saveDraft(copy.id, edited, owner);
    expect((await service.detail(copy.id, owner)).draft).toEqual(edited);
    expect(await service.detail(source.id, owner)).toEqual(sourceBefore);
    expect((await service.getPublic(source.id)).components).toEqual(published.components);
    expect(await db.manager.countBy(ComponentData, { page_id: source.id })).toBe(1);
  });
  it('stores two independent drafts, isolates owners, copies all content and deletes exactly one page', async () => {
    const a = await service.create(owner); ids.add(a.id);
    const b = await service.create(owner); ids.add(b.id);
    await service.saveDraft(a.id, testContent('问卷A'), owner);
    await service.saveDraft(b.id, testContent('问卷B'), owner);
    expect((await service.detail(a.id, owner)).draft).toEqual(testContent('问卷A'));
    expect((await service.detail(b.id, owner)).draft).toEqual(testContent('问卷B'));
    expect((await service.list(owner)).map(p => p.id)).toEqual(expect.arrayContaining([a.id, b.id]));
    expect(await service.list(other)).toEqual([]);
    for (const operation of [() => service.detail(a.id, other), () => service.saveDraft(a.id, testContent('偷改'), other),
      () => service.editCheck(a.id, other), () => service.copy(a.id, other), () => service.rename(a.id, '偷改', other),
      () => service.updateRange(a.id, { starts_at: null, ends_at: null }, other),
      () => service.setStopped(a.id, true, other), () => service.remove(a.id, other)]) {
      await expect(operation()).rejects.toThrow('问卷不存在或无权访问');
    }
    await service.updateRange(a.id, { starts_at: 60000, ends_at: 120000 }, owner);
    await service.setStopped(a.id, true, owner);
    const copy = await service.copy(a.id, owner); ids.add(copy.id);
    expect(copy).toMatchObject({ published: false, stopped: false, starts_at: null, ends_at: null });
    expect(copy.draft.components.map(c => c.id)).not.toEqual(testContent('问卷A').components.map(c => c.id));
    expect(copy.draft.components.map(c => c.options)).toEqual(testContent('问卷A').components.map(c => c.options));
    await service.rename(copy.id, '独立副本', owner);
    expect((await service.detail(a.id, owner)).page_name).toBe('问卷A');
    await expect(service.updateRange(a.id, { starts_at: 180000, ends_at: 120000 }, owner)).rejects.toThrow('开始时间必须早于结束时间');
    expect(await service.detail(a.id, owner)).toMatchObject({ starts_at: 60000, ends_at: 120000 });
    expect(await service.editCheck(a.id, owner)).toEqual({ count: 0 });
    await db.manager.save(ComponentData, { page_id: a.id, user: 'LC001-management', props: [] });
    expect(await service.editCheck(a.id, owner)).toEqual({ count: 1 });
    await expect(service.saveDraft(a.id, testContent('覆盖'), owner)).rejects.toThrow('已有 1 份答卷');
    await service.rename(a.id, '答卷后重命名', owner);
    await service.remove(a.id, owner);
    expect(await db.manager.countBy(ComponentData, { page_id: a.id })).toBe(0);
    await expect(service.detail(a.id, owner)).rejects.toThrow('问卷不存在');
    await expect(service.copy(a.id, owner)).rejects.toThrow('问卷不存在');
    expect((await service.detail(b.id, owner)).page_name).toBe('问卷B');
  });
});
