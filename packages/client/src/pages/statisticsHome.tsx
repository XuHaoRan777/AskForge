import { useEffect, useMemo, useRef, useState } from 'react';
import { ReloadOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Button, Empty, Select, Skeleton, Tabs, Tag } from 'antd';
import type { QuestionnaireStatistics } from '@lowcode/share';
import { selectComponentTypes } from '@lowcode/share';
import { questionnaires } from '../api/questionnaires';
import ManagementHeader from '../components/ManagementHeader';
import ComponentData from './statistics/ComponentData';
import ComponentSelect from './statistics/ComponentSelect';
import DataSource from './statistics/DataSource';
import PageShell, { PageContent } from '../components/PageShell';
import ResultStatistics from './statistics/ResultStatistics';
import { getStatisticsResultKey, matchesStatisticsFilters, prepareStatisticsSubmissions } from './statistics/filters';
import type { StatisticsFilter } from './statistics/filters';
import './statistics/statistics.css';

export default function StatisticsHome() {
    const { id } = useParams();
    // 换问卷时销毁旧状态，等待中的旧请求也不能写入新问卷。
    return <QuestionnaireStatisticsPage key={id} id={Number(id)} />;
}

function QuestionnaireStatisticsPage({ id }: { id: number }) {
    const navigate = useNavigate();
    const [data, setData] = useState<QuestionnaireStatistics | null>(null);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [retry, setRetry] = useState(0);
    const [filters, setFilters] = useState<StatisticsFilter[]>([]);
    const [filterKind, setFilterKind] = useState<'option' | 'result'>('option');
    const [filterComponentId, setFilterComponentId] = useState<number>();
    const [filterOptionId, setFilterOptionId] = useState<string>();
    const [filterResultKey, setFilterResultKey] = useState<string>();
    const [invalidFilterNotice, setInvalidFilterNotice] = useState('');
    const requestInFlight = useRef(false);
    const pendingRequest = useRef<Promise<QuestionnaireStatistics> | null>(null);

    useEffect(() => {
        let cancelled = false;
        requestInFlight.current = true;
        setLoading(true);
        setError('');
        if (!Number.isSafeInteger(id) || id <= 0) {
            setError('问卷地址无效');
            setLoading(false);
            requestInFlight.current = false;
            return;
        }
        const request = pendingRequest.current ?? questionnaires.statistics(id);
        pendingRequest.current = request;
        request.then(result => {
            if (cancelled) return;
            setData(result);
            setSelectedId(previous => result.components.some(component => component.id === previous)
                ? previous : result.components[0]?.id ?? null);
        }).catch(reason => {
            if (!cancelled) setError(reason instanceof Error ? reason.message.trim() || '统计加载失败，请重试' : '统计加载失败，请重试');
        }).finally(() => {
            if (!cancelled) {
                pendingRequest.current = null;
                requestInFlight.current = false;
                setLoading(false);
            }
        });
        return () => { cancelled = true; };
    }, [id, retry]);

    function refresh() {
        if (requestInFlight.current) return;
        requestInFlight.current = true;
        setLoading(true);
        setRetry(value => value + 1);
    }

    const selected = data?.components.find(component => component.id === selectedId);
    const choiceComponents = useMemo(() => data?.components.filter(component => selectComponentTypes.includes(component.type)) ?? [], [data]);
    const currentFilterComponent = choiceComponents.find(component => component.id === filterComponentId);
    const availableResults = useMemo(() => {
        if (!data?.resultConfig?.enabled) return [];
        return [
            ...data.resultConfig.rules.map((rule, index) => ({
                key: getStatisticsResultKey(data, index)!,
                label: rule.title,
            })),
            { key: getStatisticsResultKey(data, null)!, label: data.resultConfig.fallback.title },
        ];
    }, [data]);
    const preparedSubmissions = useMemo(() => data ? prepareStatisticsSubmissions(data) : [], [data]);
    const filteredPrepared = useMemo(() => preparedSubmissions.filter(item => matchesStatisticsFilters(item, filters)),
        [preparedSubmissions, filters]);
    const filteredStatistics = useMemo(() => {
        if (!data) return null;
        const reachedCounts = new Map<number, number>();
        for (const item of filteredPrepared) for (const componentId of item.reachedComponentIds) {
            const id = Number(componentId);
            reachedCounts.set(id, (reachedCounts.get(id) ?? 0) + 1);
        }
        return {
            ...data,
            components: data.components.map(component => ({
                ...component,
                reachedCount: filters.length ? reachedCounts.get(component.id) ?? 0 : component.reachedCount,
            })),
            submissions: filteredPrepared.map(item => item.submission),
        } satisfies QuestionnaireStatistics;
    }, [data, filteredPrepared, filters.length]);

    useEffect(() => {
        if (!data) return;
        const validOptionConditions = new Set(choiceComponents.flatMap(component =>
            (component.options.options ?? []).map(option => `${component.id}:${option.id}`)));
        const validResultConditions = new Set(availableResults.map(result => result.key));
        const validFilters = filters.filter(filter => {
            const valid = filter.kind === 'option'
                ? validOptionConditions.has(`${filter.componentId}:${filter.optionId}`)
                : validResultConditions.has(filter.resultKey);
            return valid;
        });
        if (validFilters.length !== filters.length) {
            setFilters(validFilters);
            setInvalidFilterNotice(`已移除 ${filters.length - validFilters.length} 条失效的筛选条件`);
        }
    }, [data, choiceComponents, availableResults, filters]);

    useEffect(() => {
        setFilterComponentId(current => choiceComponents.some(component => component.id === current)
            ? current : choiceComponents[0]?.id);
    }, [choiceComponents]);

    useEffect(() => {
        const options = currentFilterComponent?.options.options ?? [];
        setFilterOptionId(current => options.some(option => option.id === current) ? current : options[0]?.id);
    }, [currentFilterComponent]);

    useEffect(() => {
        setFilters([]);
        setInvalidFilterNotice('');
    }, [id]);

    function addFilter() {
        if (filterKind === 'option') {
            if (filterComponentId === undefined || !filterOptionId) return;
            setFilters(current => [...current, { kind: 'option', componentId: filterComponentId, optionId: filterOptionId }]);
        } else {
            if (!filterResultKey) return;
            setFilters(current => [...current, { kind: 'result', resultKey: filterResultKey }]);
        }
    }

    function addResultFilter(ruleIndex: number | null) {
        if (!data) return;
        const resultKey = getStatisticsResultKey(data, ruleIndex);
        if (resultKey) setFilters(current => [...current, { kind: 'result', resultKey }]);
    }

    function filterLabel(filter: StatisticsFilter) {
        if (filter.kind === 'result') return `结果：${availableResults.find(result => result.key === filter.resultKey)?.label ?? '未知结果'}`;
        const component = data?.components.find(item => item.id === filter.componentId);
        const option = component?.options.options?.find(item => item.id === filter.optionId);
        return `${component?.options.title ?? '未知题目'}：${option?.value ?? '未知选项'}`;
    }
    return <PageShell className="statistics-page">
        <ManagementHeader title={data ? `${data.page_name} · 数据统计` : '数据统计'} />
        <PageContent className="statistics-content">
            <div className="statistics-toolbar">
                {data && <div className="statistics-summary" aria-label="统计摘要">
                    <span>匹配 {filteredStatistics?.submissions.length ?? 0} / 全部 {data.submissions.length} 份</span>
                    <span>输入题数 <strong>{data.components.length}</strong></span>
                    <span>当前题到达人数 <strong>{filteredStatistics?.components.find(component => component.id === selectedId)?.reachedCount ?? 0}</strong></span>
                </div>}
                <Button icon={<ReloadOutlined />} loading={loading} onClick={refresh}>刷新数据</Button>
            </div>
            {error && <Alert className="statistics-error" type="error" showIcon title="无法查看统计" description={error}
                action={<Button loading={loading} onClick={refresh}>重试</Button>} />}
            {data && <section className="statistics-filter-panel" aria-label="答卷筛选">
                <div className="statistics-filter-controls">
                    <span className="statistics-filter-label">筛选条件</span>
                    <Select aria-label="条件类型" value={filterKind} onChange={value => setFilterKind(value)} options={[
                        { value: 'option', label: '选项条件' },
                        ...(data.resultConfig?.enabled ? [{ value: 'result' as const, label: '结果条件' }] : []),
                    ]} />
                    {filterKind === 'option' ? <>
                        <Select className="statistics-filter-component" aria-label="筛选题目" placeholder="选择题目" value={filterComponentId}
                            onChange={value => { setFilterComponentId(value); setFilterOptionId(undefined); }}
                            options={choiceComponents.map(component => ({ value: component.id, label: String(component.options.title ?? '未命名题目') }))} />
                        <Select aria-label="筛选选项" placeholder="选择选项" value={filterOptionId}
                            onChange={setFilterOptionId} disabled={!currentFilterComponent}
                            options={(currentFilterComponent?.options.options ?? []).map(option => ({ value: option.id, label: option.value }))} />
                    </> : <Select aria-label="筛选结果" placeholder="选择结果" value={filterResultKey}
                        onChange={setFilterResultKey} options={availableResults.map(result => ({ value: result.key, label: result.label }))} />}
                    <Button type="primary" onClick={addFilter} disabled={filterKind === 'option'
                        ? filterComponentId === undefined || !filterOptionId : !filterResultKey}>添加条件</Button>
                </div>
                <div className="statistics-filter-list">
                    {filters.map((filter, index) => <Tag key={`${filter.kind}-${index}`} closable onClose={() =>
                        setFilters(current => current.filter((_, itemIndex) => itemIndex !== index))}>{filterLabel(filter)}</Tag>)}
                    {filters.length > 0 && <Button type="link" size="small" onClick={() => setFilters([])}>清空</Button>}
                    {invalidFilterNotice && <Alert type="warning" showIcon title={invalidFilterNotice} closable
                        onClose={() => setInvalidFilterNotice('')} />}
                </div>
            </section>}
            {loading && !data ? <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"><Skeleton active /></div> :
                data && filteredStatistics && <Tabs className="statistics-tabs" defaultActiveKey="questions" destroyOnHidden items={[
                    { key: 'questions', label: '题目统计', children: (
                        filters.length && !filteredStatistics.submissions.length
                            ? <FilteredEmpty onClear={() => setFilters([])} />
                            : data.components.length ? <div className="statistics-questions">
                            <aside className="statistics-question-list statistics-scroll" aria-label="选择题目">
                                <h2>题目列表 <span className="statistics-muted">{data.components.length}</span></h2>
                                <ComponentSelect components={data.components} currentSelected={selectedId}
                                    setCurrentSelected={component => setSelectedId(component.id)} />
                            </aside>
                            <section className="statistics-question-detail statistics-scroll">
                                {selected && <DataSource currentSelected={filteredStatistics.components.find(component => component.id === selected.id)!} submissions={filteredStatistics.submissions} />}
                            </section>
                        </div> : <div className="statistics-scroll statistics-panel"><Empty description="暂无已发布题目，发布包含输入题的问卷后可查看统计">
                            <Button onClick={() => navigate('/questionnaires')}>返回问卷列表</Button>
                        </Empty></div>
                    ) },
                    { key: 'results', label: '结果统计', children: <section className="statistics-scroll statistics-panel">{filters.length && !filteredStatistics.submissions.length
                        ? <FilteredEmpty onClear={() => setFilters([])} />
                        : <ResultStatistics statistics={filteredStatistics} preparedSubmissions={filteredPrepared} onSelectResult={addResultFilter} />}</section> },
                    { key: 'submissions', label: `提交明细（${filteredStatistics.submissions.length}）`, children: <section className="statistics-scroll statistics-panel">{filters.length && !filteredStatistics.submissions.length
                        ? <FilteredEmpty onClear={() => setFilters([])} />
                        : <ComponentData statistics={filteredStatistics} allowExport={filters.length === 0} />}</section> },
                ]} />}
        </PageContent>
    </PageShell>;
}

function FilteredEmpty({ onClear }: { onClear: () => void }) {
    return <div className="statistics-scroll statistics-panel"><Empty description="没有匹配的答卷">
        <Button onClick={onClear}>清空筛选条件</Button>
    </Empty></div>;
}
