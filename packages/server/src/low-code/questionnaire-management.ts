import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { CollectionRange, CollectionStatus, QuestionnaireContent, QuestionnaireDetail, QuestionnaireSummary, nonInputComponentTypes, inputComponentTypes, isQuestionnaireTheme, isQuestionnaireFillMode, questionnaireBranchingError, remapQuestionnaireBranching } from '@lowcode/share';
import { randomUUID } from 'node:crypto';
import { DataSource, EntityManager } from 'typeorm';
import { ComponentData, Page } from './entities/low-code.eneity';
import { TCurrentUser } from '../utils/GetUserMessTool';
import { questionnaireResultError, remapQuestionnaireResults } from '@lowcode/share';

export class QuestionnaireManagement {
  constructor(protected readonly db: DataSource) {}

  id(value: unknown): number {
    const id = Number(value);
    if (!Number.isSafeInteger(id) || id <= 0) throw new BadRequestException('问卷身份无效');
    return id;
  }

  content(value: QuestionnaireContent): QuestionnaireContent {
    if (!value || typeof value.page_name !== 'string' || !value.page_name.trim() || value.page_name.length > 255 ||
      typeof value.desc !== 'string' || typeof value.tdk !== 'string' || !Array.isArray(value.components)) {
      throw new BadRequestException('问卷内容无效');
    }
    if (value.theme !== undefined && !isQuestionnaireTheme(value.theme)) {
      throw new BadRequestException('主题配置无效');
    }
    if (value.fillMode !== undefined && !isQuestionnaireFillMode(value.fillMode)) {
      throw new BadRequestException('填写模式无效');
    }
    const ids = new Set<string>();
    const components = value.components.map((comp) => {
      if (!comp || typeof comp.id !== 'string' || !comp.id || ids.has(comp.id) ||
        ![...nonInputComponentTypes, ...inputComponentTypes].includes(comp.type) ||
        !comp.options || typeof comp.options !== 'object' || Array.isArray(comp.options)) {
        throw new BadRequestException('组件配置无效');
      }
      ids.add(comp.id);
      return { id: comp.id, type: comp.type, options: JSON.parse(JSON.stringify(comp.options)) };
    });
    const branchingError = questionnaireBranchingError(value.branching, components);
    if (branchingError) throw new BadRequestException(branchingError);
    const resultError = questionnaireResultError(value.resultConfig, components, value.branching);
    if (resultError) throw new BadRequestException(resultError);
    return { page_name: value.page_name.trim(), desc: value.desc, tdk: value.tdk, components,
      ...(value.resultConfig === undefined ? {} : { resultConfig: JSON.parse(JSON.stringify(value.resultConfig)) }),
      ...(value.theme === undefined ? {} : { theme: { ...value.theme } }),
      ...(value.fillMode === undefined ? {} : { fillMode: value.fillMode }),
      ...(value.branching === undefined ? {} : { branching: JSON.parse(JSON.stringify(value.branching)) }) };
  }

  collectionStatus(page: Page, now = Date.now()): CollectionStatus {
    if (!page.published) return 'unpublished';
    if (page.stopped) return 'stopped';
    if (page.starts_at !== null && now < page.starts_at) return 'not_started';
    if (page.ends_at !== null && now >= page.ends_at) return 'expired';
    return 'open';
  }

  summary(page: Page): QuestionnaireSummary {
    return { id: page.id, page_name: page.draft!.page_name, published: page.published, stopped: page.stopped,
      starts_at: page.starts_at, ends_at: page.ends_at, collection_status: this.collectionStatus(page),
      created_at: page.created_at, updated_at: page.updated_at };
  }

  async owned(manager: EntityManager, id: number, user: TCurrentUser, lock = false): Promise<Page> {
    const page = await manager.findOne(Page, { where: { id: this.id(id), account_id: user.id },
      ...(lock ? { lock: { mode: 'pessimistic_write' as const } } : {}) });
    if (!page || !page.draft) throw new NotFoundException('问卷不存在或无权访问');
    return page;
  }

  async create(user: TCurrentUser): Promise<QuestionnaireDetail> {
    const now = Date.now();
    const page = await this.db.manager.save(Page, this.db.manager.create(Page, { account_id: user.id,
      created_at: now, updated_at: now,
      draft: { page_name: '未命名问卷', desc: '', tdk: '', components: [] } }));
    return { ...this.summary(page), draft: page.draft! };
  }

  async list(user: TCurrentUser): Promise<QuestionnaireSummary[]> {
    return (await this.db.manager.find(Page, { where: { account_id: user.id }, order: { id: 'DESC' } })).map(page => this.summary(page));
  }

  async detail(id: number, user: TCurrentUser): Promise<QuestionnaireDetail> {
    const page = await this.owned(this.db.manager, id, user);
    return { ...this.summary(page), draft: page.draft! };
  }

  async mutable(manager: EntityManager, page: Page) {
    const count = await manager.countBy(ComponentData, { page_id: page.id });
    if (count) throw new ConflictException(`已有 ${count} 份答卷，请复制为新问卷草稿继续编辑`);
  }

  async saveDraft(id: number, content: QuestionnaireContent, user: TCurrentUser) {
    const draft = this.content(content);
    return this.db.transaction(async manager => {
      const page = await this.owned(manager, id, user, true);
      await this.mutable(manager, page);
      const updated_at = Date.now();
      await manager.update(Page, page.id, { draft, updated_at });
      return { ...this.summary({ ...page, draft, updated_at }), draft };
    });
  }

  async editCheck(id: number, user: TCurrentUser) {
    const page = await this.owned(this.db.manager, id, user);
    return { count: await this.db.manager.countBy(ComponentData, { page_id: page.id }) };
  }

  async copy(id: number, user: TCurrentUser, content?: QuestionnaireContent) {
    return this.db.transaction(async manager => {
      const source = await this.owned(manager, id, user, true);
      const draft = this.content(content ?? source.draft!);
      const lineIds = new Map((draft.branching?.lines ?? []).map(line => [line.id, randomUUID()]));
      const branching = remapQuestionnaireBranching(draft.branching, draft.components, lineIds);
      draft.branching = branching.branching;
      draft.components = branching.components.map(component => ({ ...component, id: String(component.id) }));
      const ids = new Map<string, string>();
      draft.components = draft.components.map(comp => {
        const id = randomUUID();
        ids.set(comp.id, id);
        return { ...comp, id, options: { ...comp.options, ...('id' in comp.options ? { id } : {}) } };
      });
      if (draft.resultConfig) draft.resultConfig = remapQuestionnaireResults(draft.resultConfig, ids, lineIds);
      const now = Date.now();
      const page = await manager.save(Page, manager.create(Page, { account_id: user.id, created_at: now, updated_at: now, draft }));
      return { ...this.summary(page), draft: page.draft! };
    });
  }

  async rename(id: number, title: string, user: TCurrentUser) {
    if (typeof title !== 'string' || !title.trim() || title.length > 255) throw new BadRequestException('请输入 1–255 字的问卷名称');
    return this.db.transaction(async manager => {
      const page = await this.owned(manager, id, user, true);
      const draft = { ...page.draft!, page_name: title.trim() };
      const updated_at = Date.now();
      await manager.update(Page, page.id, { draft, page_name: title.trim(), updated_at });
      return { ...this.summary({ ...page, draft, updated_at }), draft };
    });
  }

  async updateRange(id: number, range: CollectionRange, user: TCurrentUser) {
    if (!range || !((range.starts_at === null && range.ends_at === null) ||
      (Number.isSafeInteger(range.starts_at) && Number.isSafeInteger(range.ends_at) &&
        Number(range.starts_at) % 60000 === 0 && Number(range.ends_at) % 60000 === 0 && Number(range.starts_at) < Number(range.ends_at)))) {
      throw new BadRequestException('请设置完整时间范围，开始时间必须早于结束时间，精确到分钟');
    }
    return this.db.transaction(async manager => {
      const page = await this.owned(manager, id, user, true);
      const fields = { starts_at: range.starts_at, ends_at: range.ends_at };
      const updated_at = Date.now();
      await manager.update(Page, page.id, { ...fields, updated_at });
      return this.summary({ ...page, ...fields, updated_at });
    });
  }

  async setStopped(id: number, stopped: boolean, user: TCurrentUser) {
    if (typeof stopped !== 'boolean') throw new BadRequestException('收集状态无效');
    return this.db.transaction(async manager => {
      const page = await this.owned(manager, id, user, true);
      const updated_at = Date.now();
      await manager.update(Page, page.id, { stopped, updated_at });
      return this.summary({ ...page, stopped, updated_at });
    });
  }

  async remove(id: number, user: TCurrentUser) {
    return this.db.transaction(async manager => {
      const page = await this.owned(manager, id, user, true);
      await manager.delete(Page, page.id);
      return { id: page.id };
    });
  }
}
