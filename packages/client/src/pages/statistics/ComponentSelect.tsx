import type { QuestionnaireStatistics } from '@lowcode/share';

type Component = QuestionnaireStatistics['components'][number];

export default function ComponentSelect({ components, currentSelected, setCurrentSelected }: {
    components: Component[];
    currentSelected: number | null;
    setCurrentSelected: (component: Component) => void;
}) {
    const types: Record<string, string> = { radio: '单选题', checkbox: '多选题', select: '下拉选择', input: '填空题', textArea: '多行文本' };
    return <div className="statistics-question-buttons">{components.map((component, index) =>
        <button key={component.id} type="button" aria-pressed={currentSelected === component.id}
            className="statistics-question-button" onClick={() => setCurrentSelected(component)}>
            <span className="statistics-question-number">{String(index + 1).padStart(2, '0')}</span>
            <span className="statistics-question-label"><span>{String(component.options.title ?? '未命名题目')}</span>
                <small>{types[component.type] ?? component.type}</small></span>
        </button>)}</div>;
}
