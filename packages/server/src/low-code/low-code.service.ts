import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { isQuestionnaireVisitorId, PostQuestionDataRequest, PublishedQuestionnaire, QuestionnaireStatistics, inputComponentTypes, selectComponentTypes,
  radioComponentDefaultConfig, checkboxComponentDefaultConfig, selectComponentDefaultConfig, getDefaultValueByConfig } from '@lowcode/share';
import { DataSource, EntityManager } from 'typeorm';
import { Component, ComponentData, Page } from './entities/low-code.eneity';
import { QuestionnaireManagement } from './questionnaire-management';
import { TCurrentUser } from '../utils/GetUserMessTool';
import { calculateQuestionnairePath, remapQuestionnaireBranching, remapQuestionnaireResults } from '@lowcode/share';
import type { QuestionnaireAiDraftRequest } from '@lowcode/share';
import { QuestionnaireAiDraftService } from './questionnaire-ai-draft';

@Injectable()
export class LowCodeService extends QuestionnaireManagement {
  constructor(dataSource: DataSource, private readonly aiDraftService: QuestionnaireAiDraftService = new QuestionnaireAiDraftService()) { super(dataSource); }

  async generateAiDraft(id: number, request: QuestionnaireAiDraftRequest, user: TCurrentUser) {
    const validId = this.id(id);
    await this.db.transaction(async manager => {
      const page = await this.owned(manager, validId, user, true);
      await this.mutable(manager, page);
    });
    const generated = await this.aiDraftService.generate(request);
    return { ...this.content(generated), ...(generated.pageCopy ? { pageCopy: generated.pageCopy } : {}) };
  }

  async publish(id: number, user: TCurrentUser) {
    return this.db.transaction(async manager => {
      const page = await this.owned(manager, id, user, true);
      await this.mutable(manager, page);
      const draft = this.content(page.draft!);
      const lineIds = new Map((draft.branching?.lines ?? []).map(line => [line.id, randomUUID()]));
      const branching = remapQuestionnaireBranching(draft.branching, draft.components, lineIds);
      await manager.delete(Component, { page_id: page.id });
      const components: string[] = [];
      const ids = new Map<string, string>();
      for (const comp of branching.components) {
        const defaults = comp.type === 'radio' ? radioComponentDefaultConfig : comp.type === 'checkbox' ? checkboxComponentDefaultConfig : comp.type === 'select' ? selectComponentDefaultConfig : null;
        const options = JSON.parse(JSON.stringify({ ...(defaults ? getDefaultValueByConfig(defaults) : {}), ...comp.options }));
        const saved = await manager.save(Component, manager.create(Component, { page_id: page.id, account_id: user.id, type: comp.type, options }));
        components.push(String(saved.id));
        ids.set(String(comp.id), String(saved.id));
      }
      await manager.update(Page, page.id, { page_name: draft.page_name, desc: draft.desc, tdk: draft.tdk,
        result_config: remapQuestionnaireResults(draft.resultConfig, ids, lineIds) ?? null,
        theme: draft.theme ?? null, fill_mode: draft.fillMode ?? 'all', branching: branching.branching ?? null,
        components, published: true, updated_at: Date.now() });
      return { id: page.id };
    });
  }

  private async published(manager: EntityManager, id: number, lock = false) {
    const page = await manager.findOne(Page, { where: { id: this.id(id), published: true },
      ...(lock ? { lock: { mode: 'pessimistic_write' as const } } : {}) });
    if (!page) throw new NotFoundException('问卷不存在、未发布或已删除');
    return page;
  }

  private async components(manager: EntityManager, page: Page) {
    const all = await manager.findBy(Component, { page_id: page.id });
    return page.components.map(id => all.find(comp => comp.id === Number(id))).filter((comp): comp is Component => !!comp);
  }

  async statistics(id: number, user: TCurrentUser): Promise<QuestionnaireStatistics> {
    return this.db.transaction('REPEATABLE READ', async manager => {
      const page = await this.owned(manager, id, user);
      const publishedComponents = page.published ? await this.components(manager, page) : [];
      const components = publishedComponents.filter(comp => inputComponentTypes.includes(comp.type));
      const answers = page.published
        ? await manager.find(ComponentData, { where: { page_id: page.id }, order: { id: 'ASC' } })
        : [];
      const reachedCounts = new Map(components.map(component => [component.id, 0]));
      for (const answer of answers) {
        const path = calculateQuestionnairePath(publishedComponents, page.branching ?? undefined,
          Object.fromEntries(answer.props.map(prop => [String(prop.id), prop.value])));
        const pathIds = new Set(path.componentIds);
        for (const component of components) {
          if (pathIds.has(component.id)) reachedCounts.set(component.id, (reachedCounts.get(component.id) ?? 0) + 1);
        }
      }
      return {
        id: page.id,
        page_name: page.published ? page.page_name : page.draft!.page_name,
        resultConfig: page.published ? page.result_config : null,
        branching: page.published ? page.branching ?? null : null,
        components: components.map(comp => ({ id: comp.id, type: comp.type, options: comp.options,
          reachedCount: reachedCounts.get(comp.id) ?? 0 })),
        submissions: answers.map(answer => ({ id: answer.id, props: answer.props })),
      };
    });
  }

  async getPublic(id: number): Promise<PublishedQuestionnaire> {
    // A transaction gives the public snapshot one consistent publication, including its components.
    return this.db.transaction('REPEATABLE READ', async manager => {
      const page = await this.published(manager, id);
      return { id: page.id, page_name: page.page_name, desc: page.desc, tdk: page.tdk, theme: page.theme, fillMode: page.fill_mode,
        branching: page.branching,
        starts_at: page.starts_at, ends_at: page.ends_at, collection_status: this.collectionStatus(page),
        componentIds: page.components,
        components: (await this.components(manager, page)).map(comp => ({ id: comp.id, type: comp.type, options: comp.options })) };
    });
  }

  async isQuestionDataPosted(visitorId: unknown, pageId: number) {
    if (!isQuestionnaireVisitorId(visitorId)) return false;
    const page = await this.published(this.db.manager, pageId);
    return !!await this.db.manager.findOneBy(ComponentData, { user: visitorId, page_id: page.id });
  }

  async postQuestionData(body: PostQuestionDataRequest) {
    if (!isQuestionnaireVisitorId(body?.visitorId)) throw new BadRequestException('访客 ID 无效');
    return this.db.transaction(async manager => {
      const page = await this.published(manager, body?.page_id, true);
      const status = this.collectionStatus(page);
      if (status !== 'open') {
        const reasons = { stopped: '已停止收集', not_started: '尚未开始收集', expired: '已结束收集', unpublished: '问卷未发布' };
        throw new BadRequestException(reasons[status]);
      }
      const components = await this.components(manager, page);
      const questions = components.filter(comp => inputComponentTypes.includes(comp.type));
      const props = body.props;
      const mismatch = () => new BadRequestException('题目或选项已更新，请重新加载问卷后填写');
      if (!Array.isArray(props) || new Set(props.map(p => p?.id)).size !== props.length) throw mismatch();
      for (const answer of props) {
        const question = questions.find(comp => comp.id === answer?.id);
        if (!question) throw mismatch();
        const value = answer.value;
        if (selectComponentTypes.includes(question.type)) {
          const choices = question.options.options;
          const values = Array.isArray(value) ? value : [value];
          const multiple = question.type === 'checkbox' || (question.type === 'select' && question.options.multiple === true);
          if (!Array.isArray(choices) || !values.length || (!multiple && values.length !== 1) ||
            values.some(v => typeof v !== 'string' || !choices.some(option => option.id === v))) throw mismatch();
        } else if (typeof value !== 'string' || !value.trim()) {
          throw new BadRequestException('请将问卷填写完整');
        }
      }
      const path = calculateQuestionnairePath(components, page.branching ?? undefined,
        Object.fromEntries(props.map(answer => [String(answer.id), answer.value])));
      const pathIds = new Set(path.componentIds);
      const reachedQuestions = questions.filter(question => pathIds.has(question.id));
      if (props.some(answer => !pathIds.has(answer.id))) throw mismatch();
      if (!path.resolved || props.length !== reachedQuestions.length) {
        throw new BadRequestException('请将问卷填写完整');
      }
      const existing = await manager.findOneBy(ComponentData, { page_id: page.id, user: body.visitorId });
      const sanitized = props.map(answer => ({ id: answer.id, value: answer.value }));
      if (existing) await manager.update(ComponentData, existing.id, { props: sanitized });
      else await manager.save(ComponentData, manager.create(ComponentData, { user: body.visitorId, page_id: page.id, props: sanitized }));
      return { data: true, msg: existing ? '已更新您的提交信息！感谢您的参与！' : '提交成功！感谢您的参与！' };
    });
  }
}
