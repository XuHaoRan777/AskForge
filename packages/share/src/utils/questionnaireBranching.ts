import { inputComponentTypes } from '../components/type';
import type { TComponentTypes } from '../components/type';
import { hasQuestionnaireValue } from './questionnaireFilling';

export interface QuestionnaireBranchLine {
  id: string;
  name: string;
  onFinish: 'return' | 'end';
}

export interface QuestionnaireBranching {
  lines: QuestionnaireBranchLine[];
}

export interface QuestionnaireBranchingComponent {
  id: string | number;
  type: TComponentTypes;
  options: Record<string, any> & {
    lineId?: string;
    options?: (Record<string, any> & { id: string; value: string; nextLine?: string | 'end' })[];
  };
}

export type QuestionnaireAnswers = Record<string, string | string[] | undefined>;

export interface QuestionnairePath {
  componentIds: (string | number)[];
  lineIds: string[];
  resolved: boolean;
  ended: boolean;
  pendingComponentId?: string | number;
}

const record = (value: unknown): value is Record<string, any> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

const allowedOptionJumpType = (component: QuestionnaireBranchingComponent) =>
  component.type === 'radio' || (component.type === 'select' && component.options.multiple !== true);

function selectedOption(component: QuestionnaireBranchingComponent, answer: QuestionnaireAnswers[string]) {
  const value = Array.isArray(answer) && answer.length === 1 ? answer[0] : answer;
  if (typeof value !== 'string' || !Array.isArray(component.options.options)) return undefined;
  return component.options.options.find((option: any) => option?.id === value);
}

export function questionnaireBranchingError(
  value: unknown,
  components: QuestionnaireBranchingComponent[],
): string | undefined {
  if (value === undefined) {
    for (const component of components) {
      if (!record(component) || !record(component.options)) return '题目配置格式无效';
      if (component.options.lineId !== undefined ||
        (Array.isArray(component.options.options) && component.options.options.some((option: any) =>
          record(option) && option.nextLine !== undefined))) {
        return '未配置答题线但存在分支引用';
      }
    }
    return;
  }
  if (!record(value) || Object.keys(value).length !== 1 || !Array.isArray(value.lines) || !value.lines.length) {
    return '答题线配置格式无效';
  }
  const lineIds = new Set<string>();
  for (const [index, line] of value.lines.entries()) {
    if (!record(line) || Object.keys(line).length !== 3 || typeof line.id !== 'string' || !line.id.trim() ||
      typeof line.name !== 'string' || !line.name.trim() || !['return', 'end'].includes(line.onFinish)) {
      return '答题线配置格式无效';
    }
    if (line.id === 'end' || line.id === 'all' || lineIds.has(line.id)) return '答题线 ID 不能重复或使用 end/all';
    lineIds.add(line.id);
    if (index === 0 && line.name.trim().length === 0) return '主线名称不能为空';
  }
  const mainLineId = value.lines[0].id;
  for (const component of components) {
    if (!record(component) || typeof component.id !== 'string' && typeof component.id !== 'number' ||
      !record(component.options)) return '题目配置格式无效';
    const lineId = component.options.lineId;
    if (lineId !== undefined && (typeof lineId !== 'string' || !lineIds.has(lineId))) return '题目引用的答题线不存在';
    if (lineId === undefined && !lineIds.has(mainLineId)) return '主线不存在';
    if (!Array.isArray(component.options.options)) continue;
    for (const option of component.options.options) {
      if (!record(option) || option.nextLine === undefined) continue;
      if (!allowedOptionJumpType(component)) return '当前题型不能设置跳转';
      if (typeof option.nextLine !== 'string' || (option.nextLine !== 'end' && !lineIds.has(option.nextLine))) {
        return '选项引用的答题线不存在';
      }
    }
  }
}

export function calculateQuestionnairePath(
  components: QuestionnaireBranchingComponent[],
  branching: QuestionnaireBranching | undefined,
  answers: QuestionnaireAnswers = {},
): QuestionnairePath {
  const lines = branching?.lines?.length ? branching.lines : [{ id: 'main', name: '主线', onFinish: 'end' as const }];
  const mainLineId = lines[0].id;
  const linesById = new Map(lines.map(line => [line.id, line]));
  const componentsByLine = new Map<string, QuestionnaireBranchingComponent[]>();
  for (const component of components) {
    const lineId = component.options.lineId ?? mainLineId;
    const lineComponents = componentsByLine.get(lineId) ?? [];
    lineComponents.push(component);
    componentsByLine.set(lineId, lineComponents);
  }

  const path: QuestionnairePath = { componentIds: [], lineIds: [], resolved: true, ended: false };
  // A calculation replays the route from scratch. Retained answers never mark a
  // line complete: only reaching its end during this replay does that.
  const positions = new Map(lines.map(line => [line.id, 0]));
  const completed = new Set<string>();
  const sources: string[] = [];
  let current = mainLineId;
  while (true) {
    if (!path.lineIds.includes(current)) path.lineIds.push(current);
    const line = linesById.get(current)!;
    const items = componentsByLine.get(current) ?? [];
    const position = positions.get(current) ?? 0;
    if (position >= items.length) {
      completed.add(current);
      if (line.onFinish === 'end') { path.ended = true; break; }
      let source = sources.pop();
      while (source !== undefined && completed.has(source)) source = sources.pop();
      if (source === undefined) { path.ended = true; break; }
      current = source;
      continue;
    }
    const component = items[position];
    positions.set(current, position + 1);
    path.componentIds.push(component.id);
    if (!inputComponentTypes.includes(component.type) || !allowedOptionJumpType(component)) continue;
    const answer = answers[String(component.id)];
    if (!hasQuestionnaireValue(answer) && Array.isArray(component.options.options) &&
      component.options.options.some(option => option?.nextLine !== undefined)) {
      path.resolved = false;
      path.pendingComponentId = component.id;
      break;
    }
    const target = selectedOption(component, answer)?.nextLine;
    if (target === 'end') { path.ended = true; break; }
    if (typeof target !== 'string' || !linesById.has(target) || completed.has(target) || target === current) continue;
    sources.push(current);
    current = target;
  }
  return path;
}

export function remapQuestionnaireBranching(
  branching: QuestionnaireBranching | undefined,
  components: QuestionnaireBranchingComponent[],
  ids: Map<string, string>,
): { branching?: QuestionnaireBranching; components: QuestionnaireBranchingComponent[] } {
  const remap = (id: string) => {
    const mapped = ids.get(id);
    if (!mapped) throw new Error('答题线身份映射缺失');
    return mapped;
  };
  const mappedBranching = branching && {
    lines: branching.lines.map(line => ({ ...line, id: remap(line.id) })),
  };
  const mappedComponents = components.map(component => ({
    ...component,
    options: {
      ...component.options,
      ...(component.options.lineId === undefined ? {} : { lineId: remap(component.options.lineId) }),
      ...(Array.isArray(component.options.options) ? {
        options: component.options.options.map((option: any) => ({
          ...option,
          ...(typeof option?.nextLine === 'string' && option.nextLine !== 'end'
            ? { nextLine: remap(option.nextLine) }
            : {}),
        })),
      } : {}),
    },
  }));
  return { branching: mappedBranching, components: mappedComponents };
}
