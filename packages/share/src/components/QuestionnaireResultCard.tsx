import React from 'react';
import type { QuestionnaireResult } from '../utils/questionnaireResults';

export function QuestionnaireResultCard({ title, result }: { title: string; result: QuestionnaireResult }) {
  return <section aria-label="本次提交结果" aria-live="polite" style={{ background: 'var(--questionnaire-muted)', borderRadius: 8, padding: 20 }}>
    <p style={{ margin: '0 0 8px' }}>{title}</p>
    <p style={{ color: 'var(--questionnaire-accent)', fontVariantNumeric: 'tabular-nums', margin: '0 0 12px' }}>本次总分：{result.score}</p>
    <h2 style={{ color: 'var(--questionnaire-title)', fontSize: 20, margin: '0 0 8px' }}>{result.title}</h2>
    <p style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{result.description}</p>
  </section>;
}
