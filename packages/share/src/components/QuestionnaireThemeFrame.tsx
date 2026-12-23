import { ConfigProvider } from 'antd';
import React, { type CSSProperties, type ReactNode } from 'react';
import { resolveQuestionnaireTheme, type QuestionnaireTheme } from '../utils/questionnaireTheme';

// One frame and token source for the canvas, preview and public questionnaire.
export function QuestionnaireThemeFrame({ theme: value, title, description, children, page = 'fill' }: {
  theme?: QuestionnaireTheme | null; title: string; description?: string; children: ReactNode;
  page?: 'fill' | 'welcome' | 'end';
}) {
  const { theme, tokens } = resolveQuestionnaireTheme(value);
  const style = {
    '--questionnaire-accent': tokens.accent, '--questionnaire-muted': tokens.muted,
    '--questionnaire-surface': tokens.surface, '--questionnaire-title': tokens.title,
    '--questionnaire-text': tokens.text, '--questionnaire-background': tokens.background,
    background: tokens.background, color: tokens.text, minHeight: page === 'fill' ? '100%' : undefined, padding: page === 'fill' ? '16px' : 0,
    width: '100%', boxSizing: 'border-box', overflowWrap: 'anywhere',
  } as CSSProperties;
  return <ConfigProvider theme={{ token: { colorPrimary: tokens.accent, colorInfo: tokens.accent,
    colorSuccess: tokens.accent, colorText: tokens.text, colorBgContainer: tokens.surface,
    colorFillAlter: tokens.muted, borderRadius: 8 } }}>
    <div className={`questionnaire-theme${page === 'fill' ? '' : ' ql-frame'}`} data-theme={theme.preset} style={style}>
      <style>{`.questionnaire-theme .questionnaire-body{min-width:0}.questionnaire-theme .questionnaire-body>*{max-width:100%;box-sizing:border-box}.questionnaire-theme .ant-input,.questionnaire-theme .ant-select{max-width:100%;min-width:0}.questionnaire-theme .ant-radio-group,.questionnaire-theme .ant-checkbox-group{max-width:100%;flex-wrap:wrap}.questionnaire-theme .ant-btn{max-width:100%;white-space:normal;height:auto;min-height:32px}.questionnaire-theme .ant-alert{border-color:var(--questionnaire-muted);background:var(--questionnaire-surface)}`}</style>
      <section data-questionnaire-page={page} style={{ maxWidth: 576, width: '100%', margin: '0 auto', background: tokens.surface, borderRadius: page === 'fill' ? 12 : 0,
        padding: page === 'fill' ? 20 : 0, minWidth: 0, overflow: 'hidden' }}>
        {page === 'fill' && <>
          <h1 style={{ color: tokens.title, fontSize: 24, fontWeight: 600, lineHeight: 1.4, margin: '0 0 12px' }}>{title}</h1>
          {description && <p style={{ margin: '0 0 16px', whiteSpace: 'pre-wrap' }}>{description}</p>}
        </>}
        <div className="questionnaire-body">{children}</div>
      </section>
    </div>
  </ConfigProvider>;
}
