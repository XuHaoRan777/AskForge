import { selectComponentTypes } from '@lowcode/share';
import type { QuestionnaireStatistics } from '@lowcode/share';

export function summarizeQuestion(component: QuestionnaireStatistics['components'][number], submissions: QuestionnaireStatistics['submissions']) {
    const choice = selectComponentTypes.includes(component.type);
    const options: { id: string; value: string }[] = Array.isArray(component.options.options) ? component.options.options : [];
    const counts = new Map(options.map(option => [option.id, 0]));
    let validAnswers = 0;
    for (const submission of submissions) {
        const answer = submission.props.find(prop => prop.id === component.id)?.value;
        const values = (Array.isArray(answer) ? answer : answer === undefined ? [] : [answer])
            .filter(value => typeof value === 'string' && value.trim().length > 0);
        if (!values.length) continue;
        validAnswers++;
        if (choice) for (const value of new Set(values)) {
            if (counts.has(value)) counts.set(value, counts.get(value)! + 1);
        }
    }
    return { validAnswers, reachedCount: component.reachedCount,
        options: options.map(option => ({ name: option.value, value: counts.get(option.id) ?? 0 })) };
}
