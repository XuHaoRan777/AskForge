import { selectComponentTypes } from '@lowcode/share';
import type { QuestionnaireStatistics } from '@lowcode/share';
import { useMemo, useState } from 'react';
import { Alert, Button, Empty, Space, Table } from 'antd';
import { excelToZip, jsonToExcel } from '../../utils/excel';

export default function ComponentData({ statistics, allowExport = true }: {
    statistics: QuestionnaireStatistics;
    allowExport?: boolean;
}) {
    const [exporting, setExporting] = useState(false);
    const [error, setError] = useState('');
    const { components, submissions, page_name } = statistics;
    const columns = useMemo(() => components.map(component => ({
        key: component.id,
        dataIndex: String(component.id),
        title: String(component.options.title ?? '未命名题目'),
        width: 180,
    })), [components]);

    const rows = useMemo(() => submissions.map(submission => {
        const row: Record<string, string | number> = { key: submission.id };
        for (const component of components) {
            const answer = submission.props.find(prop => prop.id === component.id)?.value;
            const values = answer === undefined ? [] : Array.isArray(answer) ? answer : [answer];
            if (selectComponentTypes.includes(component.type)) {
                const options: { id: string; value: string }[] = component.options.options ?? [];
                row[String(component.id)] = values.map(value =>
                    options.find(option => option.id === value)?.value ?? value).join('、');
            } else {
                row[String(component.id)] = values.join('、');
            }
        }
        return row;
    }), [components, submissions]);

    async function exportData(zip: boolean) {
        setExporting(true);
        setError('');
        try {
            const excel = await jsonToExcel({ columns, dataSources: rows, title: page_name, isWriteFile: !zip });
            if (zip) await excelToZip(excel);
        } catch (reason) {
            setError(reason instanceof Error ? `导出失败：${reason.message}` : '导出失败，请重试');
        } finally {
            setExporting(false);
        }
    }

    return <div>
        <div className="statistics-section-heading">
            <h2>提交明细 <span className="statistics-muted">{rows.length} 份</span></h2>
            <Space wrap>
                <Button title={allowExport ? undefined : '清空筛选条件后可导出全部答卷'}
                    disabled={!allowExport || !rows.length || exporting} onClick={() => void exportData(true)}>导出压缩包</Button>
                <Button title={allowExport ? undefined : '清空筛选条件后可导出全部答卷'} type="primary" loading={exporting}
                    disabled={!allowExport || !rows.length} onClick={() => void exportData(false)}>导出 Excel</Button>
            </Space>
        </div>
        {error && <Alert className="mt-4" type="error" showIcon title={error} />}
        <Table className="statistics-submissions-table" columns={columns} dataSource={rows} scroll={{ x: 'max-content' }}
            pagination={{ defaultPageSize: 10, showTotal: total => `共 ${total} 份答卷` }}
            locale={{ emptyText: <Empty description="该问卷暂无答卷" /> }} />
    </div>;
}
