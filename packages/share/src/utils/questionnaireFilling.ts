import { inputComponentTypes } from '../components/type';
import type { TComponentTypes } from '../components/type';

export type QuestionnaireFillMode = 'all' | 'step';

export function isQuestionnaireFillMode(value: unknown): value is QuestionnaireFillMode {
  return value === 'all' || value === 'step';
}

// Each step ends at its input; display content after the final input belongs to the last step.
export function groupQuestionnaireSteps<T extends { type: TComponentTypes }>(components: T[]): T[][] {
  const steps: T[][] = [];
  let pending: T[] = [];
  for (const component of components) {
    pending.push(component);
    if (inputComponentTypes.includes(component.type)) {
      steps.push(pending);
      pending = [];
    }
  }
  if (steps.length) steps[steps.length - 1].push(...pending);
  return steps;
}

export function questionnaireValueField(type: string): string | undefined {
  return ({ input: 'text', textArea: 'text', radio: 'defaultRadio', checkbox: 'defaultChecked', select: 'defaultSelected' } as Record<string, string>)[type];
}

export function hasQuestionnaireValue(value: string | string[] | undefined): boolean {
  return typeof value === 'string' ? Boolean(value.trim()) : Array.isArray(value) && value.length > 0 && value.every(v => Boolean(v));
}
