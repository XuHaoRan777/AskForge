import { selectComponentTypes } from '@lowcode/share';
import type { QuestionnaireStatistics } from '@lowcode/share';
import { Empty, List } from 'antd';
import GenerateCharts from './GenerateCharts';
import { summarizeQuestion } from './summary';

export default function DataSource({ currentSelected, submissions }: {
    currentSelected: QuestionnaireStatistics['components'][number];
    submissions: QuestionnaireStatistics['submissions'];
}) {
    const title = String(currentSelected.options.title ?? '未命名题目');
    const summary = summarizeQuestion(currentSelected, submissions);
    const heading = <div className="statistics-section-heading"><h2>{title}</h2>
        <span className="statistics-muted">到达 {summary.reachedCount} 人 · 有效回答 {summary.validAnswers} 份</span></div>;
    const values = submissions.flatMap(submission => {
        const answer = submission.props.find(prop => prop.id === currentSelected.id)?.value;
        return answer === undefined ? [] : Array.isArray(answer) ? answer : [answer];
    });
    if (selectComponentTypes.includes(currentSelected.type)) {
        const { validAnswers, reachedCount, options } = summary;
        return <div>
            {heading}
            <p className="mb-3 text-sm text-gray-600">按到达该题的人数计算；多选题每份答卷的同一选项只计一次，各选项比例之和可能超过 100%。</p>
            <ul className="statistics-option-summary">{options.map((option, index) => <li key={index}>
                <span>{option.name}</span><span>{option.value} 人（{reachedCount ? (option.value / reachedCount * 100).toFixed(1) : '0.0'}%）</span>
            </li>)}</ul>
            {validAnswers ? <GenerateCharts data={options} itemTitle={title} /> : <Empty description="该题暂无填写数据" />}
        </div>;
    }
    if (!values.length) return <div>{heading}<Empty description="该题暂无填写数据" /></div>;
    return <div>
        {heading}
        <List dataSource={values} pagination={{ pageSize: 10 }}
            renderItem={value => <List.Item><span className="whitespace-pre-wrap break-words">{value}</span></List.Item>} />
    </div>;
}
