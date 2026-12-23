import { isQuestionnaireTheme, questionnaireLifecycleDefaults, resolveQuestionnaireLifecyclePages } from '@lowcode/share';

describe('LC-009 shared questionnaire lifecycle config', () => {
  it('defaults new and empty legacy themes to disabled pages', () => {
    expect(resolveQuestionnaireLifecyclePages()).toEqual(questionnaireLifecycleDefaults);
    expect(resolveQuestionnaireLifecyclePages({ preset: 'default' })).toEqual(questionnaireLifecycleDefaults);
  });

  it('enables a legacy welcome page when existing brand material is present', () => {
    for (const theme of [
      { preset: 'default' as const, logoUrl: 'https://example.com/logo.png' },
      { preset: 'ocean' as const, coverUrl: 'https://example.com/cover.png' },
      { preset: 'warm' as const, welcomeText: '欢迎参与' },
    ]) {
      expect(resolveQuestionnaireLifecyclePages(theme).welcomePage.enabled).toBe(true);
    }
    expect(resolveQuestionnaireLifecyclePages({ preset: 'default', logoUrl: '', coverUrl: '', welcomeText: '' }).welcomePage.enabled)
      .toBe(false);
  });

  it('preserves explicit disabled state and configured layouts/text', () => {
    const theme = {
      preset: 'ocean' as const,
      logoUrl: 'https://example.com/logo.png',
      welcomePage: { enabled: false, layout: 'cover' as const, buttonText: '继续' },
      endPage: { enabled: true, layout: 'card' as const, thankYouText: '已收到' },
    };
    expect(resolveQuestionnaireLifecyclePages(theme)).toEqual({
      welcomePage: { enabled: false, layout: 'cover', buttonText: '继续' },
      endPage: { enabled: true, layout: 'cover', thankYouText: '已收到' },
    });
    expect(isQuestionnaireTheme(theme)).toBe(true);
  });

  it('rejects invalid switches, layouts, text types, and unknown fields', () => {
    const invalid = [
      { preset: 'default', welcomePage: { enabled: 'true', layout: 'centered' } },
      { preset: 'default', welcomePage: { enabled: true, layout: 'split' } },
      { preset: 'default', endPage: { enabled: true, layout: 'poster' } },
      { preset: 'default', endPage: { enabled: true, layout: 'card', thankYouText: 1 } },
      { preset: 'default', welcomePage: { enabled: true, layout: 'centered', custom: true } },
    ];
    for (const theme of invalid) expect(isQuestionnaireTheme(theme)).toBe(false);
  });

  it.each(['centered', 'cover', 'card', 'orbit'] as const)('accepts and preserves the %s template on both pages', layout => {
    const theme = { preset: 'ocean' as const, welcomeText: '欢迎',
      pageLayout: layout,
      welcomePage: { enabled: true, layout, buttonText: '参与' },
      endPage: { enabled: true, layout, thankYouText: '谢谢' } };
    expect(isQuestionnaireTheme(theme)).toBe(true);
    expect(resolveQuestionnaireLifecyclePages(JSON.parse(JSON.stringify(theme)))).toEqual({
      welcomePage: theme.welcomePage, endPage: theme.endPage,
    });
  });
});
