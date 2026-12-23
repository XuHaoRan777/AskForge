import { describe, expect, it } from 'vitest';
import type { QuestionnaireStatistics } from '@lowcode/share';
import { getStatisticsResultKey, matchesStatisticsFilters, prepareStatisticsSubmissions } from './filters';

function statistics(): QuestionnaireStatistics {
    return {
        id: 1,
        page_name: '筛选测试',
        branching: { lines: [
            { id: 'main', name: '主线', onFinish: 'return' },
            { id: 'followup', name: '追加线', onFinish: 'end' },
        ] },
        components: [
            { id: 1, type: 'radio', options: { title: '入口', options: [
                { id: 'go', value: '继续', nextLine: 'followup' }, { id: 'stop', value: '结束' },
            ] }, reachedCount: 3 },
            { id: 2, type: 'checkbox', options: { title: '兴趣', lineId: 'followup', options: [
                { id: 'a', value: '甲' }, { id: 'b', value: '乙' },
            ] }, reachedCount: 2 },
        ],
        resultConfig: {
            enabled: true,
            optionScores: [{ componentId: '1', optionId: 'go', score: 5 }],
            rules: [{ title: '继续者', conditions: [{ kind: 'option', componentId: '1', optionId: 'go' }] }],
            fallback: { title: '默认' },
        },
        submissions: [
            { id: 1, props: [{ id: 1, value: 'go' }, { id: 2, value: ['a', 'a'] }] },
            { id: 2, props: [{ id: 1, value: 'go' }, { id: 2, value: ['b'] }] },
            { id: 3, props: [{ id: 1, value: 'stop' }, { id: 2, value: ['a'] }] },
        ],
    };
}

describe('statistics submission preparation and filtering', () => {
    it('precomputes reached paths and result rule identity once for each answer set', () => {
        const prepared = prepareStatisticsSubmissions(statistics());

        expect(prepared.map(item => [...item.reachedComponentIds])).toEqual([
            ['1', '2'], ['1', '2'], ['1'],
        ]);
        expect(prepared.map(item => item.resultRuleIndex)).toEqual([0, 0, null]);
    });

    it('matches selected options including multi-select, applies all conditions, and excludes unreachable answers', () => {
        const prepared = prepareStatisticsSubmissions(statistics());

        expect(prepared.filter(item => matchesStatisticsFilters(item, [
            { kind: 'option', componentId: 1, optionId: 'go' },
            { kind: 'option', componentId: 2, optionId: 'a' },
        ])).map(item => item.submission.id)).toEqual([1]);
        expect(prepared.filter(item => matchesStatisticsFilters(item, [
            { kind: 'option', componentId: 2, optionId: 'a' },
        ])).map(item => item.submission.id)).toEqual([1]);
    });

    it('matches a rule or the default result and leaves every submission when no filters are active', () => {
        const prepared = prepareStatisticsSubmissions(statistics());

        const data = statistics();
        const ruleKey = getStatisticsResultKey(data, 0)!;
        const fallbackKey = getStatisticsResultKey(data, null)!;
        expect(prepared.filter(item => matchesStatisticsFilters(item, [{ kind: 'result', resultKey: ruleKey }]))
            .map(item => item.submission.id)).toEqual([1, 2]);
        expect(prepared.filter(item => matchesStatisticsFilters(item, [{ kind: 'result', resultKey: fallbackKey }]))
            .map(item => item.submission.id)).toEqual([3]);
        expect(prepared.filter(item => matchesStatisticsFilters(item, []))).toHaveLength(3);
    });

    it('keeps a result condition attached to the same rule after refresh reorders rules', () => {
        const original = statistics();
        const filter = { kind: 'result' as const, resultKey: getStatisticsResultKey(original, 0)! };
        const refreshed = statistics();
        refreshed.resultConfig!.rules.unshift({
            title: '新规则', conditions: [{ kind: 'option', componentId: '1', optionId: 'stop' }],
        });
        const prepared = prepareStatisticsSubmissions(refreshed);

        expect(prepared.filter(item => matchesStatisticsFilters(item, [filter])).map(item => item.submission.id))
            .toEqual([1, 2]);
    });
});
