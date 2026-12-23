import { StrictMode } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import type { QuestionnaireStatistics } from '@lowcode/share';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import StatisticsHome from './statisticsHome';

const api = vi.hoisted(() => ({ statistics: vi.fn() }));

vi.mock('../api/questionnaires', () => ({ questionnaires: api }));
vi.mock('./statistics/GenerateCharts', () => ({
    default: ({ data, itemTitle }: { data: { name: string; value: number }[]; itemTitle: string }) =>
        <div data-testid="chart">{itemTitle}: {data.map(item => `${item.name}=${item.value}`).join(', ')}</div>,
}));

function deferred<T>() {
    let resolve!: (value: T) => void;
    let reject!: (reason: unknown) => void;
    const promise = new Promise<T>((resolvePromise, rejectPromise) => {
        resolve = resolvePromise;
        reject = rejectPromise;
    });
    return { promise, resolve, reject };
}

function statistics(id: number): QuestionnaireStatistics {
    return {
        id,
        page_name: `问卷${id}`,
        components: [
            { id: 11, type: 'radio', options: { title: '第一题', options: [{ id: 'a', value: '选项甲' }] }, reachedCount: 1 },
            { id: 12, type: 'radio', options: { title: '第二题', options: [{ id: 'b', value: '选项乙' }] }, reachedCount: 1 },
        ],
        submissions: [{ id: 1, props: [{ id: 11, value: 'a' }, { id: 12, value: 'b' }] }],
    };
}

function renderPage(id = 1) {
    const router = createMemoryRouter([
        { path: '/statistics/:id', element: <StatisticsHome /> },
    ], { initialEntries: [`/statistics/${id}`] });
    render(<StrictMode><RouterProvider router={router} /></StrictMode>);
    return router;
}

async function settle<T>(request: ReturnType<typeof deferred<T>>, value: T) {
    await act(async () => { request.resolve(value); await request.promise; });
}

beforeAll(() => {
    const getComputedStyle = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation(element => getComputedStyle(element));
    vi.stubGlobal('ResizeObserver', class {
        observe = vi.fn();
        unobserve = vi.fn();
        disconnect = vi.fn();
    });
    Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: (query: string) => ({
            matches: false, media: query, onchange: null,
            addListener: () => undefined, removeListener: () => undefined,
            addEventListener: () => undefined, removeEventListener: () => undefined,
            dispatchEvent: () => false,
        }),
    });
});

beforeEach(() => { api.statistics.mockReset(); });
afterEach(() => { cleanup(); });

describe('统计页刷新与问卷切换', () => {
    it('组合选项筛选同步作用于题目、结果和提交明细', async () => {
        const data = statistics(1);
        data.components[0].options.options = [
            { id: 'a', value: '选项甲' }, { id: 'x', value: '选项丙' },
        ];
        data.resultConfig = {
            enabled: true,
            optionScores: [],
            rules: [{ title: '甲类', conditions: [{ kind: 'option', componentId: '11', optionId: 'a' }] }],
            fallback: { title: '默认' },
        };
        data.submissions = [
            { id: 1, props: [{ id: 11, value: 'a' }, { id: 12, value: 'b' }] },
            { id: 2, props: [{ id: 11, value: 'x' }, { id: 12, value: 'b' }] },
        ];
        api.statistics.mockResolvedValueOnce(data);
        renderPage();
        await screen.findByText('匹配 2 / 全部 2 份');

        fireEvent.mouseDown(screen.getByRole('combobox', { name: '筛选选项' }));
        fireEvent.click(await screen.findByRole('option', { name: '选项甲' }));
        fireEvent.keyDown(screen.getByRole('combobox', { name: '筛选选项' }), { key: 'Escape' });
        const addFilterButton = screen.getByRole('button', { name: '添加条件' });
        expect(addFilterButton.hasAttribute('disabled')).toBe(false);
        fireEvent.click(addFilterButton);
        expect(await screen.findByText('匹配 1 / 全部 2 份')).toBeTruthy();

        fireEvent.click(screen.getByRole('tab', { name: /提交明细/ }));
        await screen.findByRole('button', { name: '导出 Excel' });
        expect(screen.getByRole('button', { name: '导出 Excel' }).hasAttribute('disabled')).toBe(true);
        expect(screen.getByRole('button', { name: '导出压缩包' }).getAttribute('title'))
            .toBe('清空筛选条件后可导出全部答卷');
        expect(screen.getAllByText('选项甲').some(element => element.closest('td'))).toBe(true);
        expect(screen.queryAllByText('选项丙').some(element => element.closest('td'))).toBe(false);
        fireEvent.click(screen.getByRole('tab', { name: '结果统计' }));
        const resultRow = await screen.findByRole('row', { name: /甲类/ });
        expect(within(resultRow).getByText('1 人')).toBeTruthy();
        expect(within(resultRow).getByText('100.0%')).toBeTruthy();
        fireEvent.click(screen.getByRole('tab', { name: '题目统计' }));
        expect(await screen.findByText('到达 1 人 · 有效回答 1 份')).toBeTruthy();
    });

    it('结果统计行可一键加条件，零匹配时可清空', async () => {
        const data = statistics(1);
        data.resultConfig = {
            enabled: true, optionScores: [],
            rules: [{ title: '没人命中', conditions: [{ kind: 'option', componentId: '11', optionId: 'missing' }] }],
            fallback: { title: '默认' },
        };
        api.statistics.mockResolvedValueOnce(data);
        renderPage();
        fireEvent.click(await screen.findByRole('tab', { name: '结果统计' }));
        fireEvent.click(await screen.findByRole('row', { name: /没人命中/ }));
        expect(await screen.findByText('匹配 0 / 全部 1 份')).toBeTruthy();
        expect(screen.getByText('没有匹配的答卷')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: '清空筛选条件' }));
        expect(await screen.findByText('匹配 1 / 全部 1 份')).toBeTruthy();
    });

    it('刷新时保留仍有效条件，并移除已删除选项的条件', async () => {
        const initial = statistics(1);
        initial.components[0].options.options = [
            { id: 'a', value: '选项甲' }, { id: 'x', value: '选项丙' },
        ];
        const refreshed = statistics(1);
        refreshed.components[0].options.options = [{ id: 'x', value: '选项丙' }];
        api.statistics.mockResolvedValueOnce(initial).mockResolvedValueOnce(refreshed);
        renderPage();
        await screen.findByText('匹配 1 / 全部 1 份');
        fireEvent.click(screen.getByRole('button', { name: '添加条件' }));
        expect(screen.getByText('匹配 1 / 全部 1 份')).toBeTruthy();

        fireEvent.click(screen.getByRole('button', { name: /刷新数据/ }));
        expect(await screen.findByText('已移除 1 条失效的筛选条件')).toBeTruthy();
        expect(screen.getByText('匹配 1 / 全部 1 份')).toBeTruthy();
        expect(screen.queryByText('选项甲')).toBeNull();
    });

    it('切换三个标签不重复请求，并保留已选择题目', async () => {
        api.statistics.mockResolvedValueOnce(statistics(1));
        renderPage();
        fireEvent.click(await screen.findByRole('button', { name: /第二题/ }));
        fireEvent.click(screen.getByRole('tab', { name: '结果统计' }));
        expect(await screen.findByText('当前已发布问卷未启用结果卡')).toBeTruthy();
        fireEvent.click(screen.getByRole('tab', { name: /提交明细/ }));
        expect(await screen.findByRole('button', { name: '导出 Excel' })).toBeTruthy();
        fireEvent.click(screen.getByRole('tab', { name: '题目统计' }));
        expect(await screen.findByTestId('chart')).toHaveProperty('textContent', '第二题: 选项乙=1');
        expect(api.statistics).toHaveBeenCalledTimes(1);
    });

    it('显示题目到达人数并以到达人数作为选项比例分母', async () => {
        const data = statistics(1);
        data.components[1].reachedCount = 2;
        api.statistics.mockResolvedValueOnce(data);
        renderPage();
        fireEvent.click(await screen.findByRole('button', { name: /第二题/ }));
        expect(screen.getByText('到达 2 人 · 有效回答 1 份')).toBeTruthy();
        expect(screen.getByText('选项乙').parentElement?.textContent).toContain('50.0%');
        expect(screen.getByLabelText('统计摘要').textContent).toContain('当前题到达人数 2');
    });

    it('结果规则按条件匹配，同名结果按规则身份独立统计，默认结果和零人数规则全部展示', async () => {
        const data = statistics(1);
        data.components[0].options.options = [
            { id: 'a', value: '甲' }, { id: 'b', value: '乙' }, { id: 'c', value: '丙' },
        ];
        data.resultConfig = {
            enabled: true,
            optionScores: [{ componentId: '11', optionId: 'a', score: 5 }, { componentId: '11', optionId: 'b', score: 10 }],
            rules: [
                { title: '同名结果', description: '区间一说明', conditions: [{ kind: 'score', lineId: 'all', min: 1, max: 5 }] },
                { title: '同名结果', description: '区间二说明', conditions: [{ kind: 'score', lineId: 'all', min: 6, max: 10 }] },
                { title: '无人命中', description: '区间三说明', conditions: [{ kind: 'score', lineId: 'all', min: 11, max: 20 }] },
            ],
            fallback: { title: '同名结果', description: '默认说明' },
        };
        data.submissions = ['a', 'b', 'c', 'c'].map((value, index) => ({ id: index + 1, props: [{ id: 11, value }] }));
        api.statistics.mockResolvedValueOnce(data);
        renderPage();
        fireEvent.click(await screen.findByRole('tab', { name: '结果统计' }));
        expect(await screen.findByText('按当前已发布规则计算')).toBeTruthy();
        for (const [description, count, percent] of [
            ['区间一说明', '1 人', '25.0%'], ['区间二说明', '1 人', '25.0%'],
            ['区间三说明', '0 人', '0.0%'], ['默认说明', '2 人', '50.0%'],
        ]) {
            const row = screen.getByText(description).closest('tr')!;
            expect(within(row).getByText(count)).toBeTruthy();
            expect(within(row).getByText(percent)).toBeTruthy();
        }
        expect(screen.getByText('全部题分数 1～5 分')).toBeTruthy();
    });

    it('启用结果卡但无答卷时，区间和默认结果均显示零人数及零占比', async () => {
        const data = statistics(1);
        data.submissions = [];
        data.resultConfig = {
            enabled: true, optionScores: [],
            rules: [{ title: '普通结果', description: '说明', conditions: [{ kind: 'score', lineId: 'all', min: 0, max: 5 }] }],
            fallback: { title: '其他结果', description: '默认说明' },
        };
        api.statistics.mockResolvedValueOnce(data);
        renderPage();
        fireEvent.click(await screen.findByRole('tab', { name: '结果统计' }));
        expect(await screen.findAllByText('0 人')).toHaveLength(2);
        expect(screen.getAllByText('0.0%')).toHaveLength(2);
    });

    it('超过五条规则时按命中人数展示前五，其他规则可展开且默认结果保持最后', async () => {
        const data = statistics(1);
        data.components = [{ id: 11, type: 'radio', options: { title: '分类题', options: [
            { id: 'a', value: '甲' }, { id: 'b', value: '乙' }, { id: 'c', value: '丙' },
            { id: 'd', value: '丁' }, { id: 'e', value: '戊' }, { id: 'f', value: '己' },
        ] }, reachedCount: 7 }];
        data.resultConfig = {
            enabled: true,
            optionScores: ['a', 'b', 'c', 'd', 'e', 'f'].map((optionId, score) => ({ componentId: '11', optionId, score })),
            rules: ['a', 'b', 'c', 'd', 'e', 'f'].map((_, score) => ({
                title: `结果 ${score + 1}`,
                conditions: [{ kind: 'score' as const, lineId: 'all', min: score, max: score }],
            })),
            fallback: { title: '其他结果' },
        };
        data.submissions = ['a', 'a', 'b', 'c', 'd', 'e', 'f'].map((value, index) => ({
            id: index + 1, props: [{ id: 11, value }],
        }));
        api.statistics.mockResolvedValueOnce(data);
        renderPage();
        fireEvent.click(await screen.findByRole('tab', { name: '结果统计' }));

        const topRow = screen.getByRole('row', { name: /结果 1/ });
        expect(within(topRow).getByText('2 人')).toBeTruthy();
        expect(within(topRow).getByText('28.6%')).toBeTruthy();
        expect(screen.queryByRole('row', { name: /结果 6/ })).toBeNull();
        const remaining = screen.getByRole('button', { name: '其余 1 条规则' });
        fireEvent.click(remaining);
        expect(await screen.findByRole('row', { name: /结果 6/ })).toBeTruthy();
        expect(screen.getByText('默认结果').closest('tr')).toBeTruthy();
    });

    it('按答题线分数条件重算发布结果，并把未满足规则的答卷计入默认结果', async () => {
        const data = statistics(1);
        data.branching = { lines: [
            { id: 'main', name: '主线', onFinish: 'return' },
            { id: 'followup', name: '追加线', onFinish: 'return' },
        ] };
        data.components = [
            { id: 11, type: 'radio', options: { title: '路由题', options: [{ id: 'go', value: '继续', nextLine: 'followup' }] }, reachedCount: 2 },
            { id: 12, type: 'radio', options: { title: '追加题', lineId: 'followup', options: [{ id: 'yes', value: '通过' }] }, reachedCount: 1 },
        ];
        data.resultConfig = {
            enabled: true,
            optionScores: [
                { componentId: '11', optionId: 'go', score: 2 },
                { componentId: '12', optionId: 'yes', score: 3 },
            ],
            rules: [{ title: '支线通过', conditions: [
                { kind: 'option', componentId: '11', optionId: 'go' },
                { kind: 'score', lineId: 'followup', min: 3, max: 3 },
            ] }],
            fallback: { title: '未通过' },
        };
        data.submissions = [
            { id: 1, props: [{ id: 11, value: 'go' }, { id: 12, value: 'yes' }] },
            { id: 2, props: [{ id: 11, value: 'go' }] },
        ];
        api.statistics.mockResolvedValueOnce(data);
        renderPage();
        fireEvent.click(await screen.findByRole('tab', { name: '结果统计' }));

        const row = screen.getByText('支线通过').closest('tr')!;
        expect(within(row).getByText('1 人')).toBeTruthy();
        expect(within(row).getByText('50.0%')).toBeTruthy();
        expect(within(row).getByText(/路由题选择「继续」.*追加线分数 3～3 分/)).toBeTruthy();
        const fallback = screen.getByText('未通过').closest('tr')!;
        expect(within(fallback).getByText('1 人')).toBeTruthy();
        expect(within(fallback).getByText('50.0%')).toBeTruthy();
    });

    it('没有已发布题目时显示空态和零摘要', async () => {
        api.statistics.mockResolvedValueOnce({ id: 1, page_name: '空问卷', components: [], submissions: [] });
        renderPage();
        expect(await screen.findByText('暂无已发布题目，发布包含输入题的问卷后可查看统计')).toBeTruthy();
        expect(screen.getByLabelText('统计摘要').textContent).toMatch(/匹配\s*0\s*\/ 全部\s*0 份.*输入题数\s*0.*当前题到达人数\s*0/);
        expect(screen.queryByRole('button', { name: /导出/ })).toBeNull();
    });

    it('无答卷时禁用导出，有答卷后允许导出', async () => {
        const empty = statistics(1);
        empty.submissions = [];
        api.statistics.mockResolvedValueOnce(empty).mockResolvedValueOnce(statistics(1));
        renderPage();
        await screen.findByRole('tab', { name: /提交明细/ });
        fireEvent.click(screen.getByRole('tab', { name: /提交明细/ }));
        expect(await screen.findByText('该问卷暂无答卷')).toBeTruthy();
        expect(screen.getByRole('button', { name: '导出压缩包' }).hasAttribute('disabled')).toBe(true);
        expect(screen.getByRole('button', { name: '导出 Excel' }).hasAttribute('disabled')).toBe(true);
        fireEvent.click(screen.getByRole('button', { name: /刷新数据/ }));
        await waitFor(() => expect(screen.getByRole('button', { name: '导出压缩包' }).hasAttribute('disabled')).toBe(false));
        expect(screen.getByRole('button', { name: '导出 Excel' }).hasAttribute('disabled')).toBe(false);
    });

    it('首次只请求一次，刷新时防重、保留选题并在题目消失后回退', async () => {
        const initial = deferred<QuestionnaireStatistics>();
        const refresh = deferred<QuestionnaireStatistics>();
        const fallback = deferred<QuestionnaireStatistics>();
        api.statistics.mockReturnValueOnce(initial.promise).mockReturnValueOnce(refresh.promise).mockReturnValueOnce(fallback.promise);
        renderPage();

        expect(api.statistics).toHaveBeenCalledTimes(1);
        await settle(initial, statistics(1));
        fireEvent.click(screen.getByRole('button', { name: /第二题/ }));
        expect(screen.getByTestId('chart').textContent).toContain('第二题: 选项乙=1');

        const refreshButton = screen.getByRole('button', { name: /刷新数据/ });
        fireEvent.click(refreshButton);
        fireEvent.click(refreshButton);
        expect(api.statistics).toHaveBeenCalledTimes(2);
        const updated = statistics(1);
        updated.submissions.push({ id: 2, props: [{ id: 12, value: 'b' }] });
        await settle(refresh, updated);
        expect(screen.getByLabelText('统计摘要').textContent).toMatch(/匹配\s*2\s*\/ 全部\s*2 份/);
        expect(screen.getByText(/提交明细/).textContent).toContain('2');
        expect(screen.getByTestId('chart').textContent).toContain('第二题: 选项乙=2');

        fireEvent.click(screen.getByRole('button', { name: /刷新数据/ }));
        const withoutSecond = statistics(1);
        withoutSecond.components = withoutSecond.components.slice(0, 1);
        await settle(fallback, withoutSecond);
        expect(screen.getByTestId('chart').textContent).toContain('第一题: 选项甲=1');
        expect(api.statistics).toHaveBeenCalledTimes(3);
    });

    it('首次失败显示重试入口，空错误信息使用兜底文案', async () => {
        api.statistics.mockRejectedValueOnce(new Error('')).mockResolvedValueOnce(statistics(1));
        renderPage();
        expect(await screen.findByText('统计加载失败，请重试')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: /重\s*试/ }));
        expect(await screen.findByText('问卷1 · 数据统计')).toBeTruthy();
        expect(api.statistics).toHaveBeenCalledTimes(2);
    });

    it('刷新失败时保留上次数据和选题，重试成功后更新', async () => {
        const failed = deferred<QuestionnaireStatistics>();
        api.statistics.mockResolvedValueOnce(statistics(1)).mockReturnValueOnce(failed.promise).mockResolvedValueOnce(statistics(1));
        renderPage();
        await screen.findByText('问卷1 · 数据统计');
        fireEvent.click(screen.getByRole('button', { name: /第二题/ }));
        fireEvent.click(screen.getByRole('button', { name: /刷新数据/ }));
        await act(async () => { failed.reject(new Error('网络故障')); await failed.promise.catch(() => undefined); });
        expect(await screen.findByText('网络故障')).toBeTruthy();
        expect(screen.getByLabelText('统计摘要').textContent).toMatch(/匹配\s*1\s*\/ 全部\s*1 份/);
        expect(screen.getByTestId('chart').textContent).toContain('第二题: 选项乙=1');
        fireEvent.click(screen.getByRole('button', { name: /重\s*试/ }));
        await waitFor(() => expect(screen.queryByText('网络故障')).toBeNull());
        expect(screen.getByTestId('chart').textContent).toContain('第二题: 选项乙=1');
        expect(api.statistics).toHaveBeenCalledTimes(3);
    });

    it.each([
        ['成功', false, false],
        ['失败', true, false],
        ['成功并晚于新请求', false, true],
        ['失败并晚于新请求', true, true],
    ])('切换问卷后旧请求%s不会覆盖新问卷', async (_label, rejectOld, settleNewFirst) => {
        const oldRequest = deferred<QuestionnaireStatistics>();
        const newRequest = deferred<QuestionnaireStatistics>();
        api.statistics.mockReturnValueOnce(oldRequest.promise).mockReturnValueOnce(newRequest.promise);
        const router = renderPage(1);
        await act(async () => { await router.navigate('/statistics/2'); });
        expect(api.statistics.mock.calls).toEqual([[1], [2]]);

        if (settleNewFirst) await settle(newRequest, statistics(2));
        if (rejectOld) {
            await act(async () => { oldRequest.reject(new Error('旧请求失败')); await oldRequest.promise.catch(() => undefined); });
        } else {
            await settle(oldRequest, statistics(1));
        }
        expect(screen.queryByText('问卷1 · 数据统计')).toBeNull();
        expect(screen.queryByText('旧请求失败')).toBeNull();
        if (!settleNewFirst) {
            const refreshButton = screen.getByRole('button', { name: /刷新数据/ });
            expect(refreshButton.classList.contains('ant-btn-loading')).toBe(true);
            fireEvent.click(refreshButton);
            expect(api.statistics).toHaveBeenCalledTimes(2);
            await settle(newRequest, statistics(2));
        }
        expect(screen.getByText('问卷2 · 数据统计')).toBeTruthy();
        expect(screen.getByRole('button', { name: /刷新数据/ }).classList.contains('ant-btn-loading')).toBe(false);
    });
});
