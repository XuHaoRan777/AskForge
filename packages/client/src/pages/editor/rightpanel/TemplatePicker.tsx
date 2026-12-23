import { Select } from 'antd';
import { useId } from 'react';
import { questionnairePageTemplates, type QuestionnairePageLayout } from '@lowcode/share';

const templateOptions = (Object.keys(questionnairePageTemplates) as QuestionnairePageLayout[]).map(value => ({
  value, ...questionnairePageTemplates[value],
}));

function TemplateGlyph({ layout }: { layout: QuestionnairePageLayout }) {
  return <svg className="editor-template-glyph" viewBox="0 0 32 40" fill="none" aria-hidden="true" focusable="false">
    <rect x="3" y="2" width="26" height="36" rx="4" fill="currentColor" fillOpacity=".06" stroke="currentColor" strokeOpacity=".22" />
    {layout === 'centered' && <g stroke="currentColor" strokeLinecap="round"><path d="M12 10h8M10 19h12M12 23h8" strokeOpacity=".6" /><path d="M11 31h10" strokeWidth="3" /></g>}
    {layout === 'cover' && <><path d="M4 27c5-10 12 6 24-8v15a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3Z" fill="currentColor" fillOpacity=".16" /><path d="M4 32c9-7 15 5 24-5" stroke="currentColor" strokeOpacity=".45" /><path d="M9 11h9M9 16h14" stroke="currentColor" strokeOpacity=".65" strokeLinecap="round" /></>}
    {layout === 'card' && <g stroke="currentColor" strokeLinecap="round"><path d="M8 12h16M8 29h16" strokeOpacity=".3" /><path d="M9 8h8M9 18h14M9 22h11" strokeOpacity=".7" /></g>}
    {layout === 'orbit' && <><ellipse cx="16" cy="20" rx="10" ry="14" transform="rotate(30 16 20)" stroke="currentColor" strokeOpacity=".22" /><ellipse cx="16" cy="20" rx="7" ry="11" transform="rotate(30 16 20)" stroke="currentColor" strokeOpacity=".35" /><path d="M11 18h10M13 22h6" stroke="currentColor" strokeOpacity=".75" strokeLinecap="round" /></>}
  </svg>;
}

export default function TemplatePicker({ value, onChange }: {
  value: QuestionnairePageLayout; onChange: (layout: QuestionnairePageLayout) => void;
}) {
  const id = useId();
  return <>
    <Select<QuestionnairePageLayout, typeof templateOptions[number]> id={id}
      className="editor-theme-template-select" classNames={{ popup: { root: 'editor-theme-template-popup' } }}
      aria-label="页面样式套装" aria-describedby={`${id}-description`} value={value} size="large"
      showSearch={false} virtual={false} listHeight={352} onChange={onChange} options={templateOptions}
      labelRender={() => <span className="editor-template-selected"><TemplateGlyph layout={value} />{questionnairePageTemplates[value].label}</span>}
      optionRender={({ data }) => <span className="editor-template-option">
        <TemplateGlyph layout={data.value} />
        <span className="editor-template-option-copy"><strong>{data.label}</strong><small>{data.description}</small></span>
      </span>} />
    <p id={`${id}-description`} className="editor-theme-template-description">{questionnairePageTemplates[value].description}</p>
  </>;
}
