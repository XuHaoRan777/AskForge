import { useMemo } from 'react';
import type { KeyboardEvent } from 'react';
import { Alert, Collapse, Empty, Progress, Table, Tag } from 'antd';
import type { TableProps } from 'antd';
import type { QuestionnaireResultCondition, QuestionnaireStatistics } from '@lowcode/share';
import type { PreparedSubmission } from './filters';

type ResultRow = {
    key: string;
    title: string;
    description: string;
    conditions: string;
    count: number;
    percent: number;
    fallback: boolean;
    order: number;
};

function conditionText(condition: QuestionnaireResultCondition, statistics: QuestionnaireStatistics) {
    if (condition.kind === 'option') {
        const component = statistics.components.find(item => String(item.id) === condition.componentId);
        const option = component?.options.options?.find(item => item.id === condition.optionId);
        return `${component?.options.title ?? '未知题目'}选择「${option?.value ?? '未知选项'}」`;
    }
    const line = condition.lineId === 'all'
        ? '全部题'
        : statistics.branching?.lines.find(item => item.id === condition.lineId)?.name ?? condition.lineId;
    const range = condition.max === Number.MAX_SAFE_INTEGER
        ? `${condition.min} 分以上`
        : `${condition.min}～${condition.max} 分`;
    return `${line}分数 ${range}`;
}

export default function ResultStatistics({ statistics, preparedSubmissions, onSelectResult }: {
    statistics: QuestionnaireStatistics;
    preparedSubmissions: PreparedSubmission[];
    onSelectResult: (ruleIndex: number | null) => void;
}) {
    const { resultConfig: config, submissions } = statistics;
    const rows = useMemo(() => {
        if (!config?.enabled) return null;
        const counts = Array<number>(config.rules.length + 1).fill(0);
        for (const prepared of preparedSubmissions) counts[prepared.resultRuleIndex ?? config.rules.length]++;
        const ruleRows = config.rules.map((rule, order): ResultRow => ({
            key: `rule-${order}`,
            title: rule.title,
            description: rule.description ?? '',
            conditions: rule.conditions.map(condition => conditionText(condition, statistics)).join(' 且 '),
            count: counts[order],
            percent: submissions.length ? counts[order] / submissions.length * 100 : 0,
            fallback: false,
            order,
        }));
        if (ruleRows.length > 5) {
            ruleRows.sort((left, right) => right.count - left.count || left.order - right.order);
        }
        const fallbackCount = counts[config.rules.length];
        const fallbackRow: ResultRow = {
            key: 'fallback',
            title: config.fallback.title,
            description: config.fallback.description ?? '',
            conditions: '未命中任何规则',
            count: fallbackCount,
            percent: submissions.length ? fallbackCount / submissions.length * 100 : 0,
            fallback: true,
            order: config.rules.length,
        };
        return { ruleRows, fallbackRow };
    }, [config, submissions, statistics, preparedSubmissions]);

    if (!config?.enabled || !rows) return <Empty description="当前已发布问卷未启用结果卡" />;

    const columns: TableProps<ResultRow>['columns'] = [
        { title: '结果卡', dataIndex: 'title', width: 180, render: (title, row) => <>
            <strong>{title}</strong>{row.fallback && <Tag>默认结果</Tag>}
        </> },
        { title: '匹配条件', dataIndex: 'conditions', width: 270,
            render: conditions => <span className="statistics-result-conditions">{conditions}</span> },
        { title: '结果说明', dataIndex: 'description', render: description =>
            <span className="statistics-result-description">{description || '暂无说明'}</span> },
        { title: '命中人数', dataIndex: 'count', width: 100, render: count => `${count} 人` },
        { title: '占全部答卷', dataIndex: 'percent', width: 180,
            render: percent => <Progress percent={percent} format={() => `${percent.toFixed(1)}%`} /> },
    ];
    const foldedRows = rows.ruleRows.length > 5 ? rows.ruleRows.slice(5) : [];
    const visibleRows = rows.ruleRows.length > 5 ? rows.ruleRows.slice(0, 5) : [...rows.ruleRows, rows.fallbackRow];
    const rowProps = (row: ResultRow) => ({
        tabIndex: 0,
        style: { cursor: 'pointer' },
        onClick: () => onSelectResult(row.fallback ? null : row.order),
        onKeyDown: (event: KeyboardEvent<HTMLTableRowElement>) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onSelectResult(row.fallback ? null : row.order);
            }
        },
    });

    return <div>
        <div className="statistics-section-heading"><h2>结果分布</h2><span className="statistics-muted">共 {submissions.length} 份答卷</span></div>
        <Alert className="statistics-result-notice" type="info" showIcon title="按当前已发布规则计算"
            description="根据已提交答案重新计算结果，以全部答卷为分母；不代表提交当时的历史成绩。未命中任何规则时计入默认结果。" />
        <Table className="statistics-result-table statistics-results-table" rowKey="key" dataSource={visibleRows} pagination={false}
            scroll={{ x: 1000 }} columns={columns} onRow={rowProps} />
        {foldedRows.length > 0 && <Collapse className="statistics-result-more" bordered={false} items={[{
            key: 'remaining',
            label: `其余 ${foldedRows.length} 条规则`,
            children: <Table className="statistics-result-table statistics-results-table" rowKey="key" dataSource={foldedRows} pagination={false}
                showHeader={false} scroll={{ x: 1000 }} columns={columns} onRow={rowProps} />,
        }]} />}
        {foldedRows.length > 0 && <Table className="statistics-result-table statistics-results-table statistics-result-fallback" rowKey="key"
            dataSource={[rows.fallbackRow]} pagination={false} showHeader={false} scroll={{ x: 1000 }}
            columns={columns} onRow={rowProps} />}
    </div>;
}
