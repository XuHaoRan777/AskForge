import { calculateQuestionnairePath, calculateQuestionnaireResultFromPath } from '@lowcode/share';
import type { QuestionnaireStatistics } from '@lowcode/share';

export type StatisticsFilter =
    | { kind: 'option'; componentId: number; optionId: string }
    | { kind: 'result'; resultKey: string };

export type PreparedSubmission = {
    submission: QuestionnaireStatistics['submissions'][number];
    answers: Record<string, string | string[]>;
    reachedComponentIds: Set<string>;
    resultRuleIndex?: number | null;
    resultKey?: string;
};

export function getStatisticsResultKey(statistics: QuestionnaireStatistics, ruleIndex: number | null): string | undefined {
    const config = statistics.resultConfig;
    if (!config?.enabled) return;
    if (ruleIndex === null) return `fallback:${JSON.stringify(config.fallback)}`;
    const rule = config.rules[ruleIndex];
    if (!rule) return;
    const signature = JSON.stringify(rule);
    const occurrence = config.rules.slice(0, ruleIndex).filter(item => JSON.stringify(item) === signature).length;
    return `rule:${signature}:${occurrence}`;
}

export function prepareStatisticsSubmissions(statistics: QuestionnaireStatistics): PreparedSubmission[] {
    return statistics.submissions.map(submission => {
        const answers = Object.fromEntries(submission.props.map(prop => [String(prop.id), prop.value]));
        const path = calculateQuestionnairePath(statistics.components, statistics.branching ?? undefined, answers);
        const result = calculateQuestionnaireResultFromPath(
            statistics.resultConfig, statistics.components, answers, path, statistics.branching ?? undefined,
        );
        const resultRuleIndex = result?.matchedRuleIndex;
        return {
            submission,
            answers,
            reachedComponentIds: new Set(path.componentIds.map(String)),
            ...(result ? {
                resultRuleIndex,
                resultKey: getStatisticsResultKey(statistics, resultRuleIndex!)!,
            } : {}),
        };
    });
}

export function matchesStatisticsFilters(prepared: PreparedSubmission, filters: StatisticsFilter[]): boolean {
    return filters.every(filter => {
        if (filter.kind === 'result') return prepared.resultKey === filter.resultKey;
        const componentId = String(filter.componentId);
        if (!prepared.reachedComponentIds.has(componentId)) return false;
        const answer = prepared.answers[componentId];
        return Array.isArray(answer) ? answer.includes(filter.optionId) : answer === filter.optionId;
    });
}
