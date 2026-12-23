import { Button } from 'antd';
import React, { useId, type ReactNode } from 'react';
import { questionnaireLifecycleDefaults, resolveQuestionnaireLifecyclePages, resolveQuestionnaireTheme,
  type QuestionnaireEndPageLayout, type QuestionnaireTheme, type QuestionnaireWelcomePageLayout } from '../utils/questionnaireTheme';
import { QuestionnaireThemeFrame } from './QuestionnaireThemeFrame';

// Styles travel with the shared component in the canvas, preview and published page.
const lifecycleStyles = `
.questionnaire-theme.ql-frame{display:flex;flex-direction:column;min-height:var(--questionnaire-page-height,100dvh)}
.ql-frame>section,.ql-frame .questionnaire-body,.questionnaire-lifecycle{display:flex;flex-direction:column;flex:1;min-width:0}
.questionnaire-lifecycle{container-type:inline-size}
.questionnaire-lifecycle *{box-sizing:border-box}
.questionnaire-lifecycle .ql-page{position:relative;isolation:isolate;flex:1;min-height:420px;display:grid;grid-template-rows:auto 1fr auto;gap:clamp(20px,4vh,32px);padding:clamp(28px,5vw,48px) clamp(24px,6vw,64px) max(24px,env(safe-area-inset-bottom));color:var(--questionnaire-text);background:var(--questionnaire-surface);overflow:hidden}
.questionnaire-lifecycle .ql-header,.questionnaire-lifecycle .ql-message,.questionnaire-lifecycle .ql-footer{position:relative;z-index:1;min-width:0}
.questionnaire-lifecycle .ql-header{display:flex;flex-direction:column;align-items:center;gap:20px;text-align:center}
.questionnaire-lifecycle .ql-logo{display:block;width:auto;height:auto;max-width:min(160px,100%);max-height:64px;object-fit:contain;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none}
.questionnaire-lifecycle .ql-message{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:20px 0}
.questionnaire-lifecycle .ql-label{font-size:12px;line-height:1.5;letter-spacing:.2em;font-weight:600;color:var(--questionnaire-accent);margin:0 0 16px}
.questionnaire-lifecycle .ql-title{font-family:inherit;font-size:28px;line-height:1.5;font-weight:650;letter-spacing:-.025em;color:var(--questionnaire-title);margin:0;white-space:pre-wrap;overflow-wrap:anywhere;text-wrap:balance}
.questionnaire-lifecycle .ql-copy{font-size:17px;line-height:1.95;white-space:pre-wrap;overflow-wrap:anywhere;margin:0;max-width:30em}
.questionnaire-lifecycle .ql-footer{width:100%;align-self:end;text-align:center}
.questionnaire-lifecycle .ql-action .ant-btn{width:100%;min-height:48px;padding:12px 20px;border-radius:12px;font-size:16px;font-weight:600;line-height:1.6;box-shadow:none}
.questionnaire-lifecycle .ql-action .ant-btn:focus-visible{outline:2px solid var(--questionnaire-title);outline-offset:4px}
.questionnaire-lifecycle .ql-end-note{font-size:13px;line-height:1.8;margin:0}
.questionnaire-lifecycle .ql-symbol{display:flex;align-items:center;justify-content:center;color:var(--questionnaire-accent);margin-bottom:20px}
.questionnaire-lifecycle .ql-symbol svg{width:40px;height:40px}
.questionnaire-lifecycle .ql-page[data-page="end"]{grid-template-rows:minmax(min-content,1fr) auto minmax(min-content,1fr)}
.questionnaire-lifecycle [data-page="end"] .ql-header{align-self:start}
.questionnaire-lifecycle [data-layout="centered"]{background:radial-gradient(ellipse at 50% -22%,color-mix(in srgb,var(--questionnaire-accent) 6%,transparent),transparent 54%),linear-gradient(180deg,color-mix(in srgb,var(--questionnaire-background) 12%,var(--questionnaire-surface)),var(--questionnaire-surface) 48%,color-mix(in srgb,var(--questionnaire-muted) 9%,var(--questionnaire-surface)))}
.questionnaire-lifecycle [data-layout="centered"] .ql-action{max-width:360px;margin:auto}
.questionnaire-lifecycle [data-layout="cover"]{background:linear-gradient(180deg,color-mix(in srgb,var(--questionnaire-accent) 4%,var(--questionnaire-surface)),var(--questionnaire-surface) 52%)}
.questionnaire-lifecycle .ql-landscape{position:absolute;inset:auto 0 0;width:100%;height:clamp(180px,34%,300px);color:var(--questionnaire-accent);pointer-events:none;z-index:0}
.questionnaire-lifecycle [data-layout="cover"] .ql-header{align-items:flex-start;text-align:left;gap:24px}
.questionnaire-lifecycle [data-layout="cover"] .ql-title{font-size:34px;line-height:1.5;font-weight:550;letter-spacing:.04em}
.questionnaire-lifecycle [data-layout="cover"] .ql-message{align-items:flex-start;text-align:left;padding:24px 0 52px}
.questionnaire-lifecycle [data-layout="cover"] .ql-message:before{content:"";display:block;width:32px;height:1px;margin-bottom:22px;background:var(--questionnaire-accent);opacity:.4}
.questionnaire-lifecycle [data-layout="cover"] .ql-copy{font-size:18px;line-height:2;max-width:24em}
.questionnaire-lifecycle [data-layout="cover"] .ql-action{max-width:300px;margin:auto}
.questionnaire-lifecycle [data-layout="cover"] .ql-action .ant-btn{border-radius:999px}
.questionnaire-lifecycle [data-layout="cover"][data-page="end"] .ql-message{align-items:center;text-align:center;padding-bottom:24px}
.questionnaire-lifecycle [data-layout="cover"][data-page="end"] .ql-message:before{display:none}
.questionnaire-lifecycle [data-layout="card"]{padding-left:clamp(32px,7vw,72px);padding-right:clamp(32px,7vw,72px);background:radial-gradient(ellipse at 82% 7%,color-mix(in srgb,var(--questionnaire-accent) 6%,transparent),transparent 28%),repeating-linear-gradient(0deg,transparent 0 30px,color-mix(in srgb,var(--questionnaire-accent) 3%,transparent) 31px 32px),linear-gradient(140deg,color-mix(in srgb,var(--questionnaire-background) 38%,var(--questionnaire-surface)),var(--questionnaire-surface) 70%)}
.questionnaire-lifecycle [data-layout="card"]:before{content:"";position:absolute;inset:18px;border:1px solid color-mix(in srgb,var(--questionnaire-accent) 16%,transparent);border-radius:12px;box-shadow:0 22px 58px -42px color-mix(in srgb,var(--questionnaire-title) 42%,transparent);z-index:0;pointer-events:none}
.questionnaire-lifecycle [data-layout="card"]:after{content:"";position:absolute;right:30px;top:30px;width:54px;height:54px;border-top:1px solid color-mix(in srgb,var(--questionnaire-accent) 28%,transparent);border-right:1px solid color-mix(in srgb,var(--questionnaire-accent) 28%,transparent);border-radius:0 10px 0 0;opacity:.55;z-index:0;pointer-events:none}
.questionnaire-lifecycle [data-layout="card"] .ql-header{align-items:flex-start;text-align:left;padding:12px 10px 22px;border-bottom:1px solid color-mix(in srgb,var(--questionnaire-accent) 22%,transparent)}
.questionnaire-lifecycle [data-layout="card"] .ql-title{font-family:"Noto Serif SC","Songti SC",SimSun,serif;font-weight:500;line-height:1.42;font-size:34px}
.questionnaire-lifecycle [data-layout="card"] .ql-message{align-items:flex-start;text-align:left;padding:28px 10px}
.questionnaire-lifecycle [data-layout="card"] .ql-copy{font-family:"Noto Serif SC","Songti SC",SimSun,serif;font-size:20px;line-height:2.05;max-width:25em}
.questionnaire-lifecycle [data-layout="card"] .ql-footer{padding:22px 10px 0;border-top:1px solid color-mix(in srgb,var(--questionnaire-accent) 14%,transparent)}
.questionnaire-lifecycle [data-layout="card"] .ql-action .ant-btn{border-radius:999px;min-width:180px;width:auto}
.questionnaire-lifecycle [data-layout="card"][data-page="end"] .ql-message{align-items:center;text-align:center}
.questionnaire-lifecycle [data-layout="card"][data-page="end"] .ql-footer{text-align:center}
.questionnaire-lifecycle [data-layout="orbit"]{background:radial-gradient(ellipse at -12% 26%,color-mix(in srgb,var(--questionnaire-accent) 16%,transparent),transparent 48%),radial-gradient(ellipse at 112% 76%,color-mix(in srgb,var(--questionnaire-accent) 13%,transparent),transparent 48%),var(--questionnaire-surface)}
.questionnaire-lifecycle [data-layout="orbit"]:before,.questionnaire-lifecycle [data-layout="orbit"]:after{content:"";position:absolute;border-radius:50%;pointer-events:none;z-index:0}
.questionnaire-lifecycle [data-layout="orbit"]:before{top:10%;left:-290px;width:400px;height:470px;background:radial-gradient(ellipse at center,transparent 47%,color-mix(in srgb,var(--questionnaire-accent) 10%,transparent) 59%,transparent 72%);filter:blur(18px);transform:rotate(-28deg)}
.questionnaire-lifecycle [data-layout="orbit"]:after{bottom:2%;right:-300px;width:420px;height:500px;background:radial-gradient(ellipse at center,transparent 46%,color-mix(in srgb,var(--questionnaire-accent) 9%,transparent) 60%,transparent 72%);filter:blur(20px);transform:rotate(-28deg)}
.questionnaire-lifecycle .ql-orbit-lines{position:absolute;inset:0;width:100%;height:100%;color:var(--questionnaire-accent);pointer-events:none;z-index:0}
.questionnaire-lifecycle [data-layout="orbit"] .ql-title{font-size:30px;font-weight:520;letter-spacing:.06em}
.questionnaire-lifecycle [data-layout="orbit"] .ql-message{align-self:center;margin:8px 0;padding:36px 24px;border:1px solid color-mix(in srgb,var(--questionnaire-surface) 80%,transparent);border-radius:32px;background:linear-gradient(135deg,color-mix(in srgb,var(--questionnaire-surface) 70%,transparent),color-mix(in srgb,var(--questionnaire-surface) 38%,transparent));box-shadow:0 16px 48px color-mix(in srgb,var(--questionnaire-accent) 4%,transparent)}
.questionnaire-lifecycle [data-layout="orbit"] .ql-symbol{position:relative;filter:drop-shadow(0 0 16px color-mix(in srgb,var(--questionnaire-accent) 14%,transparent))}
.questionnaire-lifecycle [data-layout="orbit"] .ql-symbol:before,.questionnaire-lifecycle [data-layout="orbit"] .ql-symbol:after{content:"";position:absolute;border:1px solid color-mix(in srgb,var(--questionnaire-accent) 9%,transparent);border-radius:50%;filter:blur(.35px)}
.questionnaire-lifecycle [data-layout="orbit"] .ql-symbol:before{width:80px;height:80px}.questionnaire-lifecycle [data-layout="orbit"] .ql-symbol:after{width:112px;height:112px;opacity:.55}
.questionnaire-lifecycle [data-layout="orbit"] .ql-action{max-width:300px;margin:auto}
.questionnaire-lifecycle [data-layout="orbit"] .ql-action .ant-btn{border-radius:999px;box-shadow:0 0 24px color-mix(in srgb,var(--questionnaire-accent) 10%,transparent)}
@container (max-width:420px){
  .questionnaire-lifecycle .ql-page{min-height:400px;padding-left:20px;padding-right:20px}
  .questionnaire-lifecycle [data-layout="cover"]{padding-left:28px;padding-right:28px}
  .questionnaire-lifecycle [data-layout="cover"] .ql-title{font-size:28px}
  .questionnaire-lifecycle [data-layout="card"]{padding-left:28px;padding-right:28px}
  .questionnaire-lifecycle [data-layout="card"] .ql-title{font-size:29px}
  .questionnaire-lifecycle [data-layout="orbit"] .ql-title{font-size:26px}
  .questionnaire-lifecycle [data-layout="orbit"] .ql-message{padding:28px 20px;border-radius:28px}
}
`;

function PageArtwork({ layout }: { layout: QuestionnaireWelcomePageLayout }) {
  const gradientId = useId();
  if (layout === 'cover') return <svg className="ql-landscape" viewBox="0 0 576 260" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path d="M0 112C85 128 138 40 232 67S406 178 576 46V260H0Z" fill="currentColor" opacity=".05" />
    <path d="M0 182C110 80 204 205 318 138S496 82 576 120V260H0Z" fill="currentColor" opacity=".06" />
    <path d="M0 215C121 162 221 229 349 192S501 156 576 182V260H0Z" fill="currentColor" opacity=".08" />
  </svg>;
  if (layout === 'orbit') return <svg className="ql-orbit-lines" viewBox="0 0 576 800" preserveAspectRatio="none" fill="none" aria-hidden="true" focusable="false">
    <defs><linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="currentColor" stopOpacity="0" />
      <stop offset="30%" stopColor="currentColor" stopOpacity=".13" />
      <stop offset="68%" stopColor="currentColor" stopOpacity=".1" />
      <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
    </linearGradient></defs>
    <g stroke={`url(#${gradientId})`} strokeWidth=".8">
      <path d="M-50 36C190 178 172 432-46 606" /><path d="M-66 70C160 202 146 440-54 634" /><path d="M-78 108C130 226 118 450-66 666" />
      <path d="M626 196C408 352 408 602 622 770" /><path d="M642 226C436 374 432 602 634 792" /><path d="M658 258C464 396 460 614 648 816" />
    </g>
  </svg>;
  return null;
}

function PageSymbol() {
  return <span className="ql-symbol" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="20" cy="20" r="17" /><path d="m12 20 5 5 11-11" />
  </svg></span>;
}

function LifecyclePage({ theme: value, layout, page, heading, footer, children }: {
  theme?: QuestionnaireTheme | null;
  layout: QuestionnaireWelcomePageLayout;
  page: 'welcome' | 'end';
  heading?: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}) {
  const { theme } = resolveQuestionnaireTheme(value);
  return <QuestionnaireThemeFrame theme={theme} title="" page={page}>
    <style>{lifecycleStyles}</style>
    <div className="questionnaire-lifecycle">
      <div className="ql-page" data-layout={layout} data-page={page}>
        <PageArtwork layout={layout} />
        <header className="ql-header">
          {theme.logoUrl && <img key={theme.logoUrl} className="ql-logo" src={theme.logoUrl} alt="品牌标志"
            ref={image => { if (image?.complete && image.naturalWidth === 0) image.style.display = 'none'; }}
            onError={event => { event.currentTarget.style.display = 'none'; }} />}
          {heading}
        </header>
        <div className="ql-message">{children}</div>
        <footer className="ql-footer">{footer}</footer>
      </div>
    </div>
  </QuestionnaireThemeFrame>;
}

export function QuestionnaireWelcomePage({ theme, title, layout, buttonText, startDisabled, onStart }: {
  theme?: QuestionnaireTheme | null;
  title: string;
  layout?: QuestionnaireWelcomePageLayout;
  buttonText?: string;
  startDisabled?: boolean;
  onStart?: () => void;
}) {
  const config = resolveQuestionnaireLifecyclePages(theme).welcomePage;
  const welcomeText = resolveQuestionnaireTheme(theme).theme.welcomeText ?? '欢迎参与本次问卷';
  return <LifecyclePage theme={theme} layout={layout ?? config.layout} page="welcome"
    heading={<h1 className="ql-title">{title}</h1>}
    footer={onStart && <div className="ql-action"><Button type="primary" disabled={startDisabled} onClick={onStart}>
      {buttonText || config.buttonText || questionnaireLifecycleDefaults.welcomePage.buttonText}
    </Button></div>}>
    {welcomeText && <p className="ql-copy">{welcomeText}</p>}
  </LifecyclePage>;
}

export function QuestionnaireEndPage({ theme, layout, thankYouText }: {
  theme?: QuestionnaireTheme | null;
  layout?: QuestionnaireEndPageLayout;
  thankYouText?: string;
}) {
  const config = resolveQuestionnaireLifecyclePages(theme).endPage;
  return <LifecyclePage theme={theme} layout={layout ?? config.layout} page="end"
    footer={<p className="ql-end-note">本次填写已完成，可以关闭此页面。</p>}>
    <PageSymbol />
    <p className="ql-label">提交成功</p>
    <h1 className="ql-title">{thankYouText || config.thankYouText || questionnaireLifecycleDefaults.endPage.thankYouText}</h1>
  </LifecyclePage>;
}
