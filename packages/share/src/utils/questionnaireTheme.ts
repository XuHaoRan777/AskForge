export type QuestionnaireThemePreset = 'default' | 'ocean' | 'warm';
export type QuestionnairePageLayout = 'centered' | 'cover' | 'card' | 'orbit';
export type QuestionnaireWelcomePageLayout = QuestionnairePageLayout;
export type QuestionnaireEndPageLayout = QuestionnairePageLayout;

// Keep the existing layout keys so saved questionnaires remain readable.
export const questionnairePageTemplates = {
  centered: { label: '简约', description: '顶部品牌 · 居中欢迎语 · 底部按钮' },
  cover: { label: '远山叠影', description: '舒展山形 · 层叠浅色 · 宁静开场' },
  card: { label: '纸感信笺', description: '纸张纹理 · 衬线标题 · 信笺式致谢' },
  orbit: { label: '柔光环绕', description: '朦胧光晕 · 轻盈弧线 · 通透留白' },
} as const;

export interface QuestionnaireWelcomePageConfig {
  enabled: boolean;
  layout: QuestionnaireWelcomePageLayout;
  buttonText?: string;
}

export interface QuestionnaireEndPageConfig {
  enabled: boolean;
  layout: QuestionnaireEndPageLayout;
  thankYouText?: string;
}

export interface QuestionnaireTheme {
  preset: QuestionnaireThemePreset;
  /** Shared lifecycle template. Nested layout values are retained for old records. */
  pageLayout?: QuestionnairePageLayout;
  logoUrl?: string;
  coverUrl?: string;
  welcomeText?: string;
  welcomePage?: QuestionnaireWelcomePageConfig;
  endPage?: QuestionnaireEndPageConfig;
}

export const questionnaireLifecycleDefaults = {
  welcomePage: { enabled: false, layout: 'centered', buttonText: '开始答题' },
  endPage: { enabled: false, layout: 'centered', thankYouText: '感谢您的参与' },
} as const;

export const questionnaireThemes = {
  default: { label: '简约浅色', background: '#f1f5f9', surface: '#ffffff', title: '#0f172a', text: '#334155', accent: '#475569', muted: '#e2e8f0' },
  ocean: { label: '清爽蓝', background: '#eaf4ff', surface: '#ffffff', title: '#123b69', text: '#335577', accent: '#1670cc', muted: '#d6e9fc' },
  warm: { label: '暖色', background: '#fff3e8', surface: '#fffdf9', title: '#713b24', text: '#735548', accent: '#b95126', muted: '#f7dfca' },
} as const;

// Strict at the content boundary; rendering old records uses the default below.
export function isQuestionnaireTheme(value: unknown): value is QuestionnaireTheme {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const theme = value as Record<string, unknown>;
  return typeof theme.preset === 'string' && Object.hasOwn(questionnaireThemes, theme.preset) &&
    Object.keys(theme).every(key => ['preset', 'pageLayout', 'logoUrl', 'coverUrl', 'welcomeText', 'welcomePage', 'endPage'].includes(key)) &&
    (theme.pageLayout === undefined || Object.hasOwn(questionnairePageTemplates, String(theme.pageLayout))) &&
    ['logoUrl', 'coverUrl', 'welcomeText'].every(key => theme[key] === undefined || typeof theme[key] === 'string') &&
    (theme.welcomePage === undefined || isWelcomePageConfig(theme.welcomePage)) &&
    (theme.endPage === undefined || isEndPageConfig(theme.endPage));
}

function isWelcomePageConfig(value: unknown): value is QuestionnaireWelcomePageConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const config = value as Record<string, unknown>;
  return Object.keys(config).every(key => ['enabled', 'layout', 'buttonText'].includes(key)) &&
    typeof config.enabled === 'boolean' && Object.hasOwn(questionnairePageTemplates, String(config.layout)) &&
    (config.buttonText === undefined || typeof config.buttonText === 'string');
}

function isEndPageConfig(value: unknown): value is QuestionnaireEndPageConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const config = value as Record<string, unknown>;
  return Object.keys(config).every(key => ['enabled', 'layout', 'thankYouText'].includes(key)) &&
    typeof config.enabled === 'boolean' && Object.hasOwn(questionnairePageTemplates, String(config.layout)) &&
    (config.thankYouText === undefined || typeof config.thankYouText === 'string');
}

export function resolveQuestionnaireLifecyclePages(value?: QuestionnaireTheme | null) {
  const theme: QuestionnaireTheme = isQuestionnaireTheme(value) ? value : { preset: 'ocean' };
  const layout = theme.pageLayout ?? theme.welcomePage?.layout ?? theme.endPage?.layout ?? questionnaireLifecycleDefaults.welcomePage.layout;
  return {
    welcomePage: {
      ...questionnaireLifecycleDefaults.welcomePage,
      ...theme.welcomePage,
      layout,
      enabled: theme.welcomePage?.enabled ?? Boolean(theme.logoUrl || theme.coverUrl || theme.welcomeText),
    },
    endPage: {
      ...questionnaireLifecycleDefaults.endPage,
      ...theme.endPage,
      layout,
    },
  };
}

export function resolveQuestionnaireTheme(value?: QuestionnaireTheme | null) {
  const theme: QuestionnaireTheme = isQuestionnaireTheme(value) ? value : { preset: 'ocean' };
  return { theme, tokens: questionnaireThemes[theme.preset] };
}
