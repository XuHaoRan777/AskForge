import { useState, type CSSProperties } from 'react';
import { observer } from 'mobx-react-lite';
import { Button, Collapse, Form, Input, Space, Switch } from 'antd';
import { questionnaireLifecycleDefaults, questionnaireThemes, resolveQuestionnaireLifecyclePages,
  type QuestionnaireTheme } from '@lowcode/share';
import { editorPage } from '../../../store/editorSession';
import { useStorePage } from '../../../hooks';
import { UploadComponent } from '../../../components/lowCodeComponents/utils/ossFileComponents';
import TemplatePicker from './TemplatePicker';

export default observer(function ThemeFields() {
  const { updatePage } = useStorePage();
  const theme = editorPage.theme;
  const lifecyclePages = resolveQuestionnaireLifecyclePages(theme);
  const [selectingLogo, setSelectingLogo] = useState(false);
  const tokens = questionnaireThemes[theme.preset];
  function update(change: Partial<QuestionnaireTheme>) { updatePage({ theme: { ...theme, ...change } }); }
  function updatePageLayout(layout: NonNullable<QuestionnaireTheme['pageLayout']>) {
    update({ pageLayout: layout,
      welcomePage: { ...lifecyclePages.welcomePage, layout },
      endPage: { ...lifecyclePages.endPage, layout },
    });
  }
  function updateWelcomePage(change: Partial<NonNullable<QuestionnaireTheme['welcomePage']>>) {
    update({ welcomePage: { ...lifecyclePages.welcomePage, ...change } });
    if (change.enabled === false && editorPage.activeEditorPage === 'welcome') updatePage({ activeEditorPage: 'fill' });
  }
  function updateEndPage(change: Partial<NonNullable<QuestionnaireTheme['endPage']>>) {
    update({ endPage: { ...lifecyclePages.endPage, ...change } });
    if (change.enabled === false && editorPage.activeEditorPage === 'end') updatePage({ activeEditorPage: 'fill' });
  }
  return <Form layout="vertical" className="editor-theme-fields" style={{
    '--theme-preview-accent': tokens.accent, '--theme-preview-background': tokens.background,
    '--theme-preview-muted': tokens.muted, '--theme-preview-surface': tokens.surface,
  } as CSSProperties}>
    <div className="editor-theme-intro">
      <h3 className="editor-properties-heading">问卷外观</h3>
      <p>先选主题颜色，再为欢迎页和结束页搭配样式。</p>
    </div>
    <Form.Item label="主题颜色">
      <div className="editor-theme-colors" role="radiogroup" aria-label="主题颜色">
        {(Object.entries(questionnaireThemes) as [QuestionnaireTheme['preset'], typeof questionnaireThemes[QuestionnaireTheme['preset']]][])
          .map(([preset, color]) => <button key={preset} type="button" role="radio" aria-label={color.label}
            aria-checked={theme.preset === preset} onClick={() => update({ preset })}>
            <span className="editor-theme-swatch" style={{ background: color.background }} aria-hidden="true">
              <i style={{ background: color.surface }} /><b style={{ background: color.accent }} />
            </span>
            <span>{color.label}</span>
          </button>)}
      </div>
    </Form.Item>
    <Form.Item label="品牌 Logo" extra="欢迎页与结束页共用，自动等比缩放。">
      <div className="editor-theme-logo-row">
        <div className="editor-theme-logo-preview">
          {theme.logoUrl ? <img key={theme.logoUrl} src={theme.logoUrl} alt="当前品牌 Logo"
            onError={event => { event.currentTarget.style.display = 'none'; }} /> : <span>Logo</span>}
        </div>
        <Space wrap size={8}>
          <Button onClick={() => setSelectingLogo(true)}>选择资源</Button>
          {theme.logoUrl && <Button type="text" onClick={() => update({ logoUrl: '' })}>移除</Button>}
        </Space>
      </div>
      <Input aria-label="品牌 Logo URL" placeholder="或粘贴 Logo 图片链接" allowClear value={theme.logoUrl ?? ''}
        onChange={event => update({ logoUrl: event.target.value })} />
    </Form.Item>
    <Form.Item label="页面样式套装" extra="欢迎页和结束页会同步使用这一套构图。">
      <TemplatePicker value={lifecyclePages.welcomePage.layout} onChange={updatePageLayout} />
    </Form.Item>
    <Collapse className="editor-theme-sections" bordered={false} defaultActiveKey={['welcome', 'end']} items={[
      {
        key: 'welcome',
        label: <span className="editor-theme-section-title"><strong>欢迎页</strong><small>答题前的第一印象</small></span>,
        extra: <Switch size="small" aria-label="启用欢迎页" checked={lifecyclePages.welcomePage.enabled}
          onClick={(_, event) => event.stopPropagation()} onChange={enabled => updateWelcomePage({ enabled })} />,
        children: lifecyclePages.welcomePage.enabled ? <>
          <Form.Item label="欢迎语"><Input.TextArea aria-label="欢迎语" rows={3} value={theme.welcomeText ?? ''}
            onChange={event => update({ welcomeText: event.target.value })} placeholder="欢迎参与本次问卷" /></Form.Item>
          <Form.Item label="按钮文字"><Input aria-label="开始答题按钮"
            value={lifecyclePages.welcomePage.buttonText} placeholder={questionnaireLifecycleDefaults.welcomePage.buttonText}
            onChange={event => updateWelcomePage({ buttonText: event.target.value })} /></Form.Item>
        </> : <p className="editor-theme-disabled">启用后，在答题前展示欢迎页。</p>,
      },
      {
        key: 'end',
        label: <span className="editor-theme-section-title"><strong>结束页</strong><small>提交后的致谢与反馈</small></span>,
        extra: <Switch size="small" aria-label="启用结束页" checked={lifecyclePages.endPage.enabled}
          onClick={(_, event) => event.stopPropagation()} onChange={enabled => updateEndPage({ enabled })} />,
        children: lifecyclePages.endPage.enabled ? <>
          <Form.Item label="感谢语"><Input.TextArea aria-label="感谢语" rows={3}
            value={lifecyclePages.endPage.thankYouText} placeholder={questionnaireLifecycleDefaults.endPage.thankYouText}
            onChange={event => updateEndPage({ thankYouText: event.target.value })} /></Form.Item>
        </> : <p className="editor-theme-disabled">启用后，在成功提交问卷后展示结束页。</p>,
      },
    ]} />
    <p className="editor-theme-footnote">在画布上方切换页面查看效果；修改随草稿保存，发布后生效。</p>
    <UploadComponent visible={selectingLogo} type="image" onCancel={() => setSelectingLogo(false)} onChange={logoUrl => {
      update({ logoUrl });
      setSelectingLogo(false);
    }} />
  </Form>;
});
