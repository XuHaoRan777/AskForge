import type { TComponentTypes } from '../components/type';
import { calculateQuestionnairePath } from './questionnaireBranching';
import type { QuestionnaireBranching, QuestionnaireBranchingComponent, QuestionnairePath } from './questionnaireBranching';

export type QuestionnaireResultCondition =
  | { kind: 'option'; componentId: string; optionId: string }
  | { kind: 'score'; lineId: string | 'all'; min: number; max: number };

export interface QuestionnaireResultRule {
  title: string;
  description?: string;
  conditions: QuestionnaireResultCondition[];
}

export interface QuestionnaireResultValue {
  title: string;
  description?: string;
}

export interface QuestionnaireResultConfig {
  enabled: boolean;
  optionScores: { componentId: string; optionId: string; score: number }[];
  rules: QuestionnaireResultRule[];
  fallback: QuestionnaireResultValue;
}

type Component = QuestionnaireBranchingComponent & { type: TComponentTypes };
export interface QuestionnaireResult {
  score: number;
  title: string;
  description: string;
  matchedRuleIndex: number | null;
  conditionResults: boolean[][];
  lineScores: Record<string, number>;
}

export interface QuestionnaireRuleCoverageWarning {
  ruleIndex: number;
  coveredByRuleIndex: number;
  message: string;
}

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const keys = (v: Record<string, unknown>, expected: string[]) =>
  Object.keys(v).length === expected.length && expected.every(k => Object.hasOwn(v, k));
const keysWithOptional = (v: Record<string, unknown>, required: string[], optional: string[]) =>
  required.every(k => Object.hasOwn(v, k)) && Object.keys(v).every(k => required.includes(k) || optional.includes(k));
const integer = (v: unknown): v is number => Number.isSafeInteger(v) && Number(v) >= 0;
const choice = (c: Component) => ['radio', 'checkbox', 'select'].includes(c.type);

export function questionnaireResultConditionError(
  condition: unknown,
  components: Component[],
  branching?: QuestionnaireBranching,
): string | undefined {
  if (!record(condition) || typeof condition.kind !== 'string') return '结果规则条件格式无效';
  if (condition.kind === 'option') {
    if (!keys(condition, ['kind', 'componentId', 'optionId']) || typeof condition.componentId !== 'string' ||
      typeof condition.optionId !== 'string') return '选项条件格式无效';
    const comp = components.find(c => String(c.id) === condition.componentId && choice(c));
    if (!comp || !Array.isArray(comp.options.options) || !comp.options.options.some((o: any) => o?.id === condition.optionId)) {
      return '规则引用的题目或选项不存在';
    }
    return;
  }
  if (condition.kind === 'score') {
    const lineIds = new Set(branching?.lines?.length ? branching.lines.map(line => line.id) : ['main']);
    if (!keys(condition, ['kind', 'lineId', 'min', 'max']) || typeof condition.lineId !== 'string' ||
      (condition.lineId !== 'all' && !lineIds.has(condition.lineId)) || !integer(condition.min) ||
      !integer(condition.max) || condition.min > condition.max) return '分数条件须引用现有答题线并使用有效的非负整数范围';
    return;
  }
  return '结果规则条件类型无效';
}

// The same validation runs before editor save/preview and before server save/publish.
export function questionnaireResultError(value: unknown, components: Component[], branching?: QuestionnaireBranching): string | undefined {
  if (value === undefined) return;
  if (!record(value) || !keys(value, ['enabled', 'optionScores', 'rules', 'fallback']) ||
    typeof value.enabled !== 'boolean' || !Array.isArray(value.optionScores) || !Array.isArray(value.rules) ||
    !record(value.fallback) || !keysWithOptional(value.fallback, ['title'], ['description']) ||
    typeof value.fallback.title !== 'string' ||
    (value.fallback.description !== undefined && typeof value.fallback.description !== 'string')) return '结果卡配置格式无效';
  if (value.rules.length > 20) return '结果规则不能超过 20 条';
  if (value.enabled && !value.fallback.title.trim()) return '启用结果卡时默认结果标题必填';
  const lineIds = new Set((branching?.lines?.length ? branching.lines.map(line => line.id) : ['main']));
  const seen = new Set<string>();
  for (const rule of value.optionScores) {
    if (!record(rule) || !keys(rule, ['componentId', 'optionId', 'score']) || typeof rule.componentId !== 'string' ||
      typeof rule.optionId !== 'string' || !integer(rule.score) || rule.score > 100) return '选项分值必须为 0～100 整数';
    const key = JSON.stringify([rule.componentId, rule.optionId]);
    if (seen.has(key)) return '同一题目选项不能重复配置分值';
    seen.add(key);
    const comp = components.find(c => String(c.id) === rule.componentId && choice(c));
    if (!comp || !Array.isArray(comp.options.options) || !comp.options.options.some((o: any) => o?.id === rule.optionId)) return '计分题目或选项已删除，请移除失效分值';
  }
  for (const rule of value.rules) {
    if (!record(rule) || !keysWithOptional(rule, ['title', 'conditions'], ['description']) ||
      typeof rule.title !== 'string' || !rule.title.trim() ||
      (rule.description !== undefined && typeof rule.description !== 'string') || !Array.isArray(rule.conditions)) {
      return '结果规则格式无效，且标题必填';
    }
    if (rule.conditions.length === 0) return '结果规则至少需要一个条件';
    for (const condition of rule.conditions) {
      const error = questionnaireResultConditionError(condition, components, branching);
      if (error) return error;
    }
  }
  if (!keysWithOptional(value.fallback, ['title'], ['description'])) return '默认结果格式无效';
  return;
}

// AI-generated categories must each match a complete answer; manual rules keep their existing validation.
export function questionnaireResultReachabilityError(value: unknown, components: Component[]): string | undefined {
  const error = questionnaireResultError(value, components);
  if (error) return error;
  if (!record(value) || !Array.isArray(value.optionScores) || !Array.isArray(value.rules) || !record(value.fallback)) {
    return '结果分类配置格式无效';
  }
  const config = value as unknown as QuestionnaireResultConfig;
  const questions = components.filter(choice);
  if (!questions.length) return '当前候选没有可计分的选择题，无法生成结果分类';
  const scores = new Map(config.optionScores.map(rule => [JSON.stringify([rule.componentId, rule.optionId]), rule.score]));
  const questionTotals = questions.map(question => {
    if (!Array.isArray(question.options.options) || question.options.options.length === 0) return new Set<number>();
    const optionScores = question.options.options.map((option: { id: string }) =>
      scores.get(JSON.stringify([String(question.id), option.id])) ?? 0);
    if (question.type !== 'checkbox' && !(question.type === 'select' && question.options.multiple === true)) {
      return new Set(optionScores);
    }
    let subsetTotals = new Set([0]);
    for (const score of optionScores) {
      const next = new Set(subsetTotals);
      for (const total of subsetTotals) next.add(total + score);
      subsetTotals = next;
    }
    if (!optionScores.includes(0)) subsetTotals.delete(0);
    return subsetTotals;
  });
  let totals = new Set([0]);
  for (const choices of questionTotals) {
    const next = new Set<number>();
    for (const total of totals) for (const score of choices) next.add(total + score);
    totals = next;
  }
  const scoreRange = (rule: QuestionnaireResultRule) => rule.conditions.find(
    condition => condition.kind === 'score' && condition.lineId === 'all');
  if (config.rules.some(rule => {
    const range = scoreRange(rule);
    return !range || ![...totals].some(total => total >= range.min && total <= range.max);
  })) return '每个结果规则都必须命中至少一种完整答案';
  if (![...totals].some(total => !config.rules.some(rule => {
    const range = scoreRange(rule);
    return range && total >= range.min && total <= range.max;
  }))) return '默认结果必须能命中至少一种完整答案';
}

export function migrateRangesToRules(value: unknown): QuestionnaireResultConfig {
  if (!record(value) || !keys(value, ['enabled', 'optionScores', 'ranges', 'fallback']) ||
    typeof value.enabled !== 'boolean' || !Array.isArray(value.optionScores) || !Array.isArray(value.ranges) ||
    !record(value.fallback) || !keysWithOptional(value.fallback, ['title'], ['description'])) {
    throw new Error('旧结果区间配置格式无效');
  }
  const rules = value.ranges.map(range => {
    if (!record(range) || !keysWithOptional(range, ['min', 'max', 'title'], ['description'])) {
      throw new Error('旧结果区间格式无效');
    }
    return {
      title: range.title as string,
      ...(range.description === undefined ? {} : { description: range.description as string }),
      conditions: [{ kind: 'score' as const, lineId: 'all', min: range.min as number, max: range.max as number }],
    };
  });
  return {
    enabled: value.enabled,
    optionScores: value.optionScores as QuestionnaireResultConfig['optionScores'],
    rules,
    fallback: { ...value.fallback } as QuestionnaireResultValue,
  };
}

export function remapQuestionnaireResults(
  config: QuestionnaireResultConfig | undefined,
  componentIds: Map<string, string>,
  lineIds?: Map<string, string>,
): QuestionnaireResultConfig | undefined {
  if (!config) return;
  const remapComponent = (id: string) => {
    const mapped = componentIds.get(id);
    if (!mapped) throw new Error('计分组件身份映射缺失');
    return mapped;
  };
  return {
    ...config,
    optionScores: config.optionScores.map(rule => ({ ...rule, componentId: remapComponent(rule.componentId) })),
    rules: config.rules.map(rule => ({
      ...rule,
      conditions: rule.conditions.map(condition => condition.kind === 'option'
        ? { ...condition, componentId: remapComponent(condition.componentId) }
        : { ...condition, lineId: condition.lineId === 'all' ? 'all' : remapLine(condition.lineId, lineIds) }),
    })),
    fallback: { ...config.fallback },
  };
}

function remapLine(id: string, lineIds?: Map<string, string>) {
  const mapped = lineIds?.get(id);
  if (!mapped && id === 'main' && !lineIds?.size) return 'main';
  if (!mapped) throw new Error('计分答题线身份映射缺失');
  return mapped;
}

function scoreConstraints(rule: QuestionnaireResultRule) {
  const constraints = new Map<string, { min: number; max: number }>();
  for (const condition of rule.conditions) {
    if (condition.kind !== 'score') continue;
    const current = constraints.get(condition.lineId);
    const next = current
      ? { min: Math.max(current.min, condition.min), max: Math.min(current.max, condition.max) }
      : { min: condition.min, max: condition.max };
    if (next.min > next.max) return null;
    constraints.set(condition.lineId, next);
  }
  return constraints.size ? constraints : null;
}

function covers(previous: QuestionnaireResultRule, later: QuestionnaireResultRule) {
  const previousScores = scoreConstraints(previous);
  const laterScores = scoreConstraints(later);
  if (!previousScores || !laterScores) return false;
  for (const [lineId, range] of previousScores) {
    const laterRange = laterScores.get(lineId);
    if (!laterRange || laterRange.min < range.min || laterRange.max > range.max) return false;
  }
  return true;
}

function optionConditionsKey(rule: QuestionnaireResultRule) {
  return JSON.stringify(rule.conditions.filter(condition => condition.kind === 'option')
    .map(condition => [condition.componentId, condition.optionId]).sort((a, b) =>
      `${a[0]}\0${a[1]}`.localeCompare(`${b[0]}\0${b[1]}`)));
}

export function questionnaireRuleCoverageWarnings(config: QuestionnaireResultConfig): QuestionnaireRuleCoverageWarning[] {
  const warnings: QuestionnaireRuleCoverageWarning[] = [];
  for (let ruleIndex = 0; ruleIndex < config.rules.length; ruleIndex++) {
    const rule = config.rules[ruleIndex];
    const hasScore = rule.conditions.some(condition => condition.kind === 'score');
    if (!hasScore) continue;
    const optionKey = optionConditionsKey(rule);
    const scoreOnly = rule.conditions.every(condition => condition.kind === 'score');
    const hasOptions = rule.conditions.some(condition => condition.kind === 'option');
    const coveredByRuleIndex = config.rules.slice(0, ruleIndex).findIndex(previous => {
      const previousScoreOnly = previous.conditions.every(condition => condition.kind === 'score');
      const sameOptions = optionConditionsKey(previous) === optionKey;
      if (scoreOnly && previousScoreOnly) return covers(previous, rule);
      return hasOptions && sameOptions && covers(previous, rule);
    });
    if (coveredByRuleIndex >= 0) {
      warnings.push({ ruleIndex, coveredByRuleIndex,
        message: `规则 ${ruleIndex + 1} 已被规则 ${coveredByRuleIndex + 1} 完全覆盖，不会被命中` });
    }
  }
  return warnings;
}

export function calculateQuestionnaireResult(config: QuestionnaireResultConfig | null | undefined, components: Component[],
  answers: Record<string, string | string[]>, branching?: QuestionnaireBranching): QuestionnaireResult | null {
  if (!config?.enabled) return null;
  const path = calculateQuestionnairePath(components, branching, answers);
  return calculateQuestionnaireResultFromPath(config, components, answers, path, branching);
}

export function calculateQuestionnaireResultFromPath(config: QuestionnaireResultConfig | null | undefined,
  components: Component[], answers: Record<string, string | string[]>, path: QuestionnairePath,
  branching?: QuestionnaireBranching): QuestionnaireResult | null {
  if (!config?.enabled) return null;
  const reachedComponents = new Set(path.componentIds.map(String));
  const mainLineId = branching?.lines?.[0]?.id ?? 'main';
  const lineScores: Record<string, number> = Object.fromEntries(path.lineIds.map(lineId => [lineId, 0]));
  let score = 0;
  for (const comp of components.filter(choice)) {
    const componentId = String(comp.id);
    if (!reachedComponents.has(componentId)) continue;
    const answer = answers[componentId];
    const multiple = comp.type === 'checkbox' || (comp.type === 'select' && comp.options.multiple === true);
    const selected = multiple ? (Array.isArray(answer) ? [...new Set(answer)] : [])
      : typeof answer === 'string' ? [answer] : Array.isArray(answer) && answer.length === 1 ? answer : [];
    const lineId = comp.options.lineId ?? mainLineId;
    for (const optionId of selected) {
      if (!comp.options.options?.some((o: any) => o.id === optionId)) continue;
      const points = config.optionScores.find(r => r.componentId === componentId && r.optionId === optionId)?.score ?? 0;
      score += points;
      lineScores[lineId] = (lineScores[lineId] ?? 0) + points;
    }
  }
  lineScores.all = score;
  const conditionResults = config.rules.map(rule => rule.conditions.map(condition => {
    if (condition.kind === 'option') {
      if (!reachedComponents.has(condition.componentId)) return false;
      const answer = answers[condition.componentId];
      const component = components.find(item => String(item.id) === condition.componentId);
      const multiple = component?.type === 'checkbox' || (component?.type === 'select' && component.options.multiple === true);
      return multiple
        ? Array.isArray(answer) && answer.includes(condition.optionId)
        : typeof answer === 'string' ? answer === condition.optionId : Array.isArray(answer) && answer.length === 1 && answer[0] === condition.optionId;
    }
    if (condition.lineId !== 'all' && !Object.hasOwn(lineScores, condition.lineId)) return false;
    const value = condition.lineId === 'all' ? score : lineScores[condition.lineId];
    return value >= condition.min && value <= condition.max;
  }));
  const matchedRuleIndex = conditionResults.findIndex(results => results.length > 0 && results.every(Boolean));
  const result = matchedRuleIndex < 0 ? config.fallback : config.rules[matchedRuleIndex];
  return {
    score,
    title: result.title,
    description: result.description ?? '',
    matchedRuleIndex: matchedRuleIndex < 0 ? null : matchedRuleIndex,
    conditionResults,
    lineScores,
  };
}
