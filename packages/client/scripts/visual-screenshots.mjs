import { chromium } from 'playwright';
import { readFile, mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const clientRoot = fileURLToPath(new URL('..', import.meta.url));
const repoRoot = path.resolve(clientRoot, '../..');
const outputRoot = path.resolve(clientRoot, '../../docs/work/LC-019-statistics-release-profile-direction-01/evidence/screenshots');
const requestedOutput = process.argv.find((argument, index) => process.argv[index - 1] === '--output');
const outputDirectory = path.resolve(requestedOutput ?? outputRoot);
const selectedScreensArgument = process.argv.find((argument, index) => process.argv[index - 1] === '--only');
const selectedScreens = selectedScreensArgument?.split(/[\s,]+/).filter(Boolean) ?? null;
const shouldCaptureScreen = screen => selectedScreens === null || selectedScreens.some(name => name === screen || name.startsWith(`${screen}-`));
const selectedWidthsArgument = process.argv.find((argument, index) => process.argv[index - 1] === '--widths');
const widths = selectedWidthsArgument
  ? selectedWidthsArgument.split(/[\s,]+/).filter(Boolean).map(Number)
  : [1440, 1024, 769, 767, 390];
const shouldBuildConsistency = selectedScreens === null || (selectedScreens.includes('editor') && selectedScreens.includes('preview') && widths.includes(1440) && widths.includes(1024));
const selectedHeightArgument = process.argv.find((argument, index) => process.argv[index - 1] === '--height');
const height = selectedHeightArgument ? Number(selectedHeightArgument) : 1000;
const variableFile = path.join(clientRoot, 'src/assets/base.css');
const visualCheckFile = 'F:/project/workflow/tool/visual-check.md';
const references = path.join(repoRoot, '.visual/client/shots/desktop-final');
const baseUrl = 'http://127.0.0.1:4177';

const variableSource = await readFile(variableFile, 'utf8');
const rootVariables = variableSource.match(/:root\s*\{([\s\S]*?)\n\}/)?.[1] ?? '';
const palette = [...new Set(rootVariables.match(/#[\da-f]{3,8}\b/gi) ?? [])].map(color => color.toUpperCase());
const visualCheckText = await readFile(visualCheckFile, 'utf8');
const visualSection = visualCheckText.split('## 三 实现页')[1] ?? '';
const visualScript = visualSection.match(/```js\r?\n([\s\S]*?)\r?\n```/)?.[1]
  ?.replace('headingFont: null,', 'headingFont: /WenKai|文楷/i,')
  ?.replace('minTouch: 0,', 'minTouch: 0,')
  ?.replace('palette: null,', `palette: ${JSON.stringify(palette)},`);
if (!visualScript) throw new Error(`Could not extract the implementation-page check from ${visualCheckFile}`);
const surveyNames = [
  '季度服务体验回访', '新员工入职30天反馈', '线上活动报名信息', '产品功能需求征集',
  '合作伙伴满意度调查', '内部培训课程报名', '品牌视觉方向投票', '客户支持月度回顾',
  '年度大会讲者信息', '课程结束学习反馈', '用户访谈预约意向', '门店服务质量检查',
];
const statusForIndex = ['open', 'not_started', 'open', 'expired', 'unpublished', 'open', 'stopped', 'unpublished', 'not_started', 'stopped', 'unpublished', 'expired'];
const statusProperties = {
  open: { published: true, stopped: false },
  not_started: { published: true, stopped: false },
  stopped: { published: true, stopped: true },
  expired: { published: true, stopped: false },
  unpublished: { published: false, stopped: false },
};
const typicalItems = surveyNames.map((page_name, index) => {
  const collection_status = statusForIndex[index];
  const base = Date.now() - (index * 67 + 9) * 60_000;
  return {
    id: index + 1,
    page_name,
    collection_status,
    ...statusProperties[collection_status],
    created_at: base - 12 * 60 * 60_000,
    updated_at: base,
    starts_at: collection_status === 'not_started' ? base + 4 * 60 * 60_000 : null,
    ends_at: collection_status === 'expired' ? base - 60 * 60_000 : null,
  };
});

const editorDraft = {
  id: 1,
  page_name: '季度服务体验回访',
  desc: '请结合最近一次使用体验完成问卷，预计需要 4 分钟。',
  tdk: '',
  fillMode: 'all',
  theme: {
    preset: 'ocean',
    welcomePage: { enabled: true, layout: 'centered', buttonText: '开始答题' },
    endPage: { enabled: true, layout: 'centered', thankYouText: '感谢您的参与，意见已记录。' },
  },
  branching: { lines: [
    { id: 'main', name: '主线', onFinish: 'return' },
    { id: 'branch', name: '补充意见', onFinish: 'return' },
  ] },
  components: [
    { id: 'q1', type: 'radio', options: { title: '您平均每周创建几份问卷？', options: [
      { id: 'q1-a', value: '不到 1 份' }, { id: 'q1-b', value: '1–3 份', nextLine: 'branch' },
      { id: 'q1-c', value: '4–6 份' }, { id: 'q1-d', value: '7 份以上' },
    ], defaultRadio: '1–3 份' } },
    { id: 'q2', type: 'input', options: { title: '最近一次编辑时，哪一步最费时间？', placeholder: '请输入', text: '调整题目顺序' } },
    { id: 'q3', type: 'select', options: { title: '您主要服务的团队规模', options: [
      { label: '1–10 人', value: '1–10 人' }, { label: '11–50 人', value: '11–50 人' }, { label: '51 人以上', value: '51 人以上' },
    ], defaultSelected: '11–50 人' } },
    { id: 'q4', type: 'checkbox', options: { title: '您常用哪些题型？', options: [
      { id: 'q4-a', value: '单选题' }, { id: 'q4-b', value: '文本题' }, { id: 'q4-c', value: '下拉题' },
    ], defaultChecked: ['单选题', '文本题'] } },
    { id: 'q5', type: 'textArea', options: { title: '希望改进的功能', placeholder: '请描述具体场景', text: '希望批量调整题目顺序，并能快速预览填写效果。' } },
    { id: 'q6', type: 'radio', options: { title: '整体使用体验如何？', options: [
      { id: 'q6-a', value: '非常满意' }, { id: 'q6-b', value: '比较满意' }, { id: 'q6-c', value: '一般' },
    ], defaultRadio: '比较满意' } },
    { id: 'q7', type: 'input', options: { title: '最近一次创建问卷的日期', placeholder: '请选择日期', text: '2026-11-28' } },
    { id: 'q8', type: 'textArea', options: { title: '还有什么想补充？', placeholder: '可选填写', text: '暂无其他建议。' } },
    { id: 'q9', type: 'input', options: { title: '哪项协作能力对您最重要？', lineId: 'branch', placeholder: '请输入', text: '多人共同编辑' } },
  ],
};

const profileAvatar = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#d9eaff"/><circle cx="60" cy="45" r="24" fill="#f0c6a6"/><path d="M31 43c0-23 12-34 30-34 20 0 31 14 29 38-8-6-16-10-27-10-10 0-20 4-31 11z" fill="#27364b"/><path d="M18 120c3-27 18-43 42-43s40 16 43 43" fill="#0958d9"/></svg>')}`;

function statisticsData({ empty = false } = {}) {
  const scoreOptions = Array.from({ length: 5 }, (_, index) => ({
    id: `score-${index + 1}`,
    value: ['很满意', '满意', '一般', '不太满意', '很不满意'][index],
  }));
  return {
    id: 1,
    page_name: '季度服务体验回访',
    components: [
      { id: 11, type: 'radio', options: { title: '您对最近一次问卷填写体验的评分？', options: scoreOptions }, reachedCount: empty ? 0 : 120 },
      { id: 12, type: 'input', options: { title: '哪一步最需要改进？' }, reachedCount: empty ? 0 : 120 },
      { id: 13, type: 'select', options: { title: '您主要在哪种设备上填写？', options: [
        { id: 'desktop', value: '电脑' }, { id: 'mobile', value: '手机' },
      ] }, reachedCount: empty ? 0 : 120 },
    ],
    resultConfig: {
      enabled: true,
      optionScores: scoreOptions.map((option, index) => ({ componentId: '11', optionId: option.id, score: index + 1 })),
      rules: Array.from({ length: 8 }, (_, index) => ({
        title: ['体验顺畅', '反馈积极', '整体稳定', '仍有提升空间', '需要重点跟进', '重点跟进（二）', '重点跟进（三）', '待进一步了解'][index],
        description: '根据当前已发布规则计算的结果。',
        conditions: [{ kind: 'score', lineId: 'all', min: index + 1, max: index + 1 }],
      })),
      fallback: { title: '其他反馈', description: '未命中上述规则。' },
    },
    submissions: empty ? [] : Array.from({ length: 120 }, (_, index) => ({
      id: index + 1,
      props: [
        { id: 11, value: scoreOptions[index % scoreOptions.length].id },
        { id: 12, value: ['创建题目时不容易找到设置', '手机填写体验不错', '希望预览更容易发现'][index % 3] },
        { id: 13, value: index % 2 ? 'mobile' : 'desktop' },
      ],
    })),
  };
}

const response = (data, status = 200) => ({
  status,
  contentType: 'application/json',
  body: JSON.stringify({ code: status >= 400 ? -1 : 0, data, msg: status >= 400 ? '演示错误' : undefined }),
});

async function installApiMocks(page, getItems, options = {}) {
  if (options.delayExportForScreenshot) await page.route('**/src/utils/excel.ts*', async route => {
    const response = await route.fetch();
    const source = await response.text();
    const marker = 'const workbook = new ExcelJs.Workbook();';
    if (!source.includes(marker)) throw new Error('Could not find the Excel export entry point for the visual delay');
    await route.fulfill({
      response,
      body: source.replace(marker, `await new Promise(resolve => setTimeout(resolve, 600));\n    ${marker}`),
    });
  });
  await page.route('**/low_code/**', async route => {
    const url = new URL(route.request().url());
    const endpoint = url.pathname;
    // 用户接口和真实后端一样是两层 data：service 返回 { data }，拦截器再包 { code, data }
    if (endpoint.endsWith('/user/profile')) {
      await route.fulfill(response({ data: { username: '林知夏', head_img: options.profileAvatar ?? '' } }));
      return;
    }
    if (endpoint.endsWith('/user/profile/avatar')) {
      if (options.holdProfileUpload) await new Promise(resolve => { options.releaseProfileUpload = resolve; });
      await route.fulfill(options.failProfileUpload
        ? { status: 500, contentType: 'application/json', body: JSON.stringify({ code: -1, data: null, msg: '' }) }
        : response({ data: { head_img: profileAvatar }, msg: '头像保存成功' }));
      return;
    }
    if (endpoint.endsWith('/questionnaires') && route.request().method() === 'GET') {
      const state = getItems();
      if (state.wait) await new Promise(resolve => { state.release = resolve; });
      await route.fulfill(state.error ? response(null, 500) : response(state.items));
      return;
    }
    if (endpoint.endsWith('/edit-check')) {
      await route.fulfill(response({ count: options.editor ? 0 : 3 }));
      return;
    }
    if (endpoint.endsWith('/statistics')) {
      await route.fulfill(response(statisticsData({ empty: options.emptyStatistics })));
      return;
    }
    if (/\/questionnaires\/\d+$/.test(endpoint) && route.request().method() === 'GET') {
      const draft = structuredClone(editorDraft);
      if (options.stepwise) draft.fillMode = 'step';
      if (options.preview) draft.components[0].options.defaultRadio = '4–6 份';
      await route.fulfill(response({ ...typicalItems[0], id: 1, page_name: draft.page_name, draft }));
      return;
    }
    if (endpoint.endsWith('/draft') && route.request().method() === 'PUT') {
      if (options.holdSave) await new Promise(resolve => { options.releaseSave = resolve; });
      await route.fulfill(response({ id: 1, draft: editorDraft }));
      return;
    }
    if (endpoint.endsWith('/publish') && route.request().method() === 'POST') {
      if (options.holdPublish) await new Promise(resolve => { options.releasePublish = resolve; });
      await route.fulfill(response({ id: 1 }));
      return;
    }
    if (endpoint.endsWith('/copy')) {
      await route.fulfill(response({ ...typicalItems[0], id: 100, page_name: '季度服务体验回访（副本）' }));
      return;
    }
    if (endpoint.endsWith('/collection')) {
      await route.fulfill(response({ ...typicalItems[0], collection_status: 'stopped' }));
      return;
    }
    if (endpoint.endsWith('/range')) {
      await route.fulfill(response({ ...typicalItems[0], starts_at: null, ends_at: null }));
      return;
    }
    if (endpoint.endsWith('/name')) {
      await route.fulfill(response(typicalItems[0]));
      return;
    }
    if (route.request().method() === 'POST' && endpoint.endsWith('/questionnaires')) {
      await route.fulfill(response({ id: 101, page_name: '新建问卷', draft: { components: [] } }));
      return;
    }
    await route.fulfill(response({ id: Number(endpoint.split('/').at(-1)) || 1 }));
  });
  await page.route('**/user/**', async route => {
    const endpoint = new URL(route.request().url()).pathname;
    if (endpoint.endsWith('/user/profile')) await route.fulfill(response({ data: { username: '林知夏', head_img: options.profileAvatar ?? '' } }));
    else if (endpoint.endsWith('/user/profile/avatar')) {
      if (options.holdProfileUpload) await new Promise(resolve => { options.releaseProfileUpload = resolve; });
      await route.fulfill(options.failProfileUpload
        ? { status: 500, contentType: 'application/json', body: JSON.stringify({ code: -1, data: null, msg: '' }) }
        : response({ data: { head_img: profileAvatar }, msg: '头像保存成功' }));
    }
    else if (endpoint.endsWith('/captcha')) await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ code: 0, data: '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="40"><rect width="100" height="40" fill="#eaf3ff"/><text x="20" y="27" fill="#0958d9">A7K9</text></svg>' }) });
    else await route.fulfill(response({ token: 'demo-token' }));
  });
}

async function createBrowserPage(browser, width, loggedIn, getItems, options = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  if (loggedIn) await context.addInitScript(() => localStorage.setItem('token', 'Bearer demo-token'));
  const page = await context.newPage();
  await installApiMocks(page, getItems, options);
  return { context, page };
}

async function waitForQuestionnaireState(page, title = '我的问卷') {
  await page.waitForURL('**/#/questionnaires');
  await page.getByRole('heading', { name: title }).waitFor();
}

async function saveScreenshot(page, name, comparisonImage) {
  const screenMatches = selectedScreens === null || selectedScreens.some(screen => {
    if (screen === 'questionnaires') return name.startsWith('questionnaires-') || name.startsWith('questionnaire-');
    if (screen === 'workspace') return name.startsWith('questionnaires-typical-');
    if (screen === 'landing') return name.startsWith('landing-first-');
    if (screen === 'login') return name.startsWith('login-mode-');
    if (screen === 'register') return name.startsWith('register-mode-');
    if (screen === 'login-error') return name.startsWith('login-error-');
    if (screen === 'register-error') return name.startsWith('register-error-');
    if (screen === 'landing-modal-closed') return name.startsWith('landing-modal-closed-');
    return name === screen || name.startsWith(`${screen}-`);
  });
  if (!screenMatches) return;
  const fullPage = !(/^(landing-first|login|register|preview-)|^questionnaire-(copy-edit|rename|range|delete|more)/.test(name));
  const renderedImage = await page.screenshot({ path: path.join(outputDirectory, `${name}.png`), fullPage, animations: 'disabled' });
  if (!comparisonImage) return;
  const image = await readFile(comparisonImage);
  const dataUri = `data:image/png;base64,${image.toString('base64')}`;
  const resultUri = `data:image/png;base64,${renderedImage.toString('base64')}`;
  const comparisonPage = await page.context().newPage();
  await comparisonPage.setViewportSize({ width: 2880, height: 1100 });
  await comparisonPage.setContent(`<main style="display:grid;grid-template-columns:1fr 1fr;align-items:start;gap:12px;min-width:100vw;background:#e8edf3;padding:12px;font-family:Arial,sans-serif"><section style="background:white;overflow:auto"><h2 style="margin:12px;font-size:14px">方向 01</h2><img src="${dataUri}" style="display:block;width:100%;height:auto"></section><section style="background:white;overflow:auto"><h2 style="margin:12px;font-size:14px">工程实现</h2><img src="${resultUri}" style="display:block;width:100%;height:auto"></section></main>`);
  await comparisonPage.screenshot({ path: path.join(outputDirectory, `${name}-comparison.png`), fullPage: true, animations: 'disabled' });
  await comparisonPage.close();
}

const viteCli = path.join(clientRoot, 'node_modules', 'vite', 'bin', 'vite.js');
const server = spawn(process.execPath, [viteCli, '--host', '127.0.0.1', '--port', '4177', '--strictPort'], {
  cwd: clientRoot,
  stdio: 'ignore',
  windowsHide: true,
});
let browser;
try {
  let serverReady = false;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const result = await fetch(baseUrl);
      serverReady = result.ok;
      if (serverReady) break;
    } catch { /* Vite is still starting. */ }
    await delay(500);
  }
  if (!serverReady) throw new Error(`Vite failed to start on ${baseUrl}`);
  browser = await chromium.launch({ channel: 'chromium', headless: true });
  await mkdir(outputDirectory, { recursive: true });
  const visualChecks = [];

  for (const width of widths) {
    let items = typicalItems;
    const itemState = { get items() { return items; }, set items(value) { items = value; }, wait: false, error: false };
    if (selectedScreens === null || selectedScreens.some(screen => ['landing', 'login', 'register', 'login-error', 'register-error', 'landing-modal-closed'].includes(screen))) {
    const publicSession = await createBrowserPage(browser, width, false, () => itemState);
    const { page } = publicSession;
    page.on('pageerror', error => console.error(`Browser error at ${width}px: ${error.message}`));
    await page.goto(`${baseUrl}/#/`);
    await page.locator('#landing-title').waitFor().catch(async error => {
      console.error(`Landing route at ${width}px: ${page.url()}`);
      console.error((await page.locator('body').innerText()).slice(0, 500));
      throw error;
    });
    await saveScreenshot(page, `landing-first-${width}`, width === 1440 ? path.join(references, '01-landing.png') : null);
    visualChecks.push({ screen: 'landing', ...(await page.evaluate(script => eval(script), visualScript)) });
    if (selectedScreens === null || selectedScreens.some(screen => ['login', 'register', 'landing-modal-closed'].includes(screen))) {
    await page.getByRole('button', { name: '开始使用' }).click();
    await page.getByRole('heading', { name: '登录后继续管理问卷' }).waitFor();
    await page.locator('.auth-modal .auth-card').waitFor({ state: 'visible' });
    await page.waitForTimeout(250);
    await saveScreenshot(page, `login-mode-${width}`, width === 1440 ? path.join(references, '01-login-modal.png') : null);
    await page.locator('.auth-form__submit button').click();
    await page.locator('.auth-form__fields .ant-form-item-explain-error').first().waitFor();
    await saveScreenshot(page, `login-error-${width}`);
    await page.getByRole('tab', { name: '注册' }).click();
    await page.getByRole('heading', { name: '注册', exact: true }).waitFor();
    await page.locator('.auth-modal .auth-card').waitFor({ state: 'visible' });
    await page.waitForTimeout(250);
    await saveScreenshot(page, `register-mode-${width}`);
    await page.getByRole('button', { name: '创建账号' }).click();
    await page.locator('.auth-form__fields .ant-form-item-explain-error').first().waitFor();
    await saveScreenshot(page, `register-error-${width}`);
    await page.mouse.click(4, 4);
    await page.waitForFunction(() => document.activeElement?.getAttribute('data-login-trigger') === 'start');
    await saveScreenshot(page, `landing-modal-closed-${width}`);
    await page.getByRole('button', { name: '开始使用' }).click();
    await page.keyboard.press('Escape');
    await page.locator('.auth-modal').waitFor({ state: 'hidden' });
    await page.waitForFunction(() => document.activeElement?.getAttribute('data-login-trigger') === 'start', null, { timeout: 3000 }).catch(async error => {
      console.error(`Escape focus restore at ${width}px: ${page.url()}`);
      console.error(`Active element: ${await page.evaluate(() => document.activeElement?.outerHTML)}`);
      throw error;
    });
    }
    await publicSession.context.close();
    }

    if (selectedScreens === null || selectedScreens.includes('questionnaires') || selectedScreens.includes('workspace')) {
    const listSession = await createBrowserPage(browser, width, true, () => itemState);
    const listPage = listSession.page;
    await listPage.goto(`${baseUrl}/#/questionnaires`);
    await waitForQuestionnaireState(listPage);
    await listPage.locator('.workspace-header-trailing').getByText('林知夏').waitFor({ state: 'attached' });
    await saveScreenshot(listPage, `questionnaires-typical-${width}`, width === 1440 ? path.join(references, '01-questionnaires.png') : null);
    visualChecks.push({ screen: 'workspace', ...(await listPage.evaluate(script => eval(script), visualScript)) });

    if (selectedScreens === null || selectedScreens.includes('questionnaires')) {
    const emptyData = async () => { items = []; await listPage.reload(); await waitForQuestionnaireState(listPage); await listPage.locator('.questionnaires-card-list:visible .ant-empty-description, .questionnaires-desktop-table:visible .ant-empty-description').waitFor(); };
    await emptyData();
    await saveScreenshot(listPage, `questionnaires-empty-${width}`);
    items = Array.from({ length: 48 }, (_, index) => ({ ...typicalItems[index % typicalItems.length], id: 200 + index, page_name: `月度服务回访问卷 ${String(index + 1).padStart(2, '0')}` }));
    await listPage.reload(); await waitForQuestionnaireState(listPage);
    await saveScreenshot(listPage, `questionnaires-many-${width}`);
    items = [{ ...typicalItems[0], page_name: '这是一个非常非常长的问卷名称用于检查在窄屏表格中是否保持可读并能完整查看名称与操作入口' }];
    await listPage.reload(); await waitForQuestionnaireState(listPage);
    await saveScreenshot(listPage, `questionnaires-long-title-${width}`);

    itemState.wait = true; itemState.release = null; items = typicalItems;
    const loadingPromise = listPage.reload();
    await listPage.locator('.questionnaires-table .ant-spin-spinning:visible').waitFor();
    await saveScreenshot(listPage, `questionnaires-loading-${width}`);
    itemState.wait = false; itemState.release?.(); await loadingPromise; await waitForQuestionnaireState(listPage);
    itemState.error = true; await listPage.reload(); await listPage.getByText('问卷列表加载失败，请重试').waitFor();
    await saveScreenshot(listPage, `questionnaires-error-${width}`);
    itemState.error = false; await listPage.reload(); await waitForQuestionnaireState(listPage);

    await listPage.getByRole('button', { name: '新建问卷' }).click();
    await listPage.waitForURL('**/#/editor/101');
    await saveScreenshot(listPage, `questionnaire-create-open-${width}`);
    await listPage.goto(`${baseUrl}/#/questionnaires`); await waitForQuestionnaireState(listPage);
    await listPage.locator('.questionnaires-table__name:visible').first().click();
    await listPage.getByRole('dialog').getByText('复制并编辑').waitFor();
    await saveScreenshot(listPage, `questionnaire-copy-edit-open-${width}`);
    await listPage.keyboard.press('Escape');
    await listPage.getByRole('button', { name: '“季度服务体验回访”的更多操作' }).click();
    await listPage.getByRole('menuitem', { name: '重命名' }).click();
    await listPage.getByRole('dialog', { name: '重命名问卷' }).waitFor();
    await saveScreenshot(listPage, `questionnaire-rename-open-${width}`);
    await listPage.keyboard.press('Escape');
    await listPage.getByRole('button', { name: '“季度服务体验回访”的更多操作' }).click();
    await listPage.getByRole('menuitem', { name: '收集时间' }).click();
    await listPage.getByRole('dialog', { name: '收集时间' }).waitFor();
    await saveScreenshot(listPage, `questionnaire-range-open-${width}`);
    await listPage.keyboard.press('Escape');
    await listPage.getByRole('button', { name: '“季度服务体验回访”的更多操作' }).click();
    await listPage.getByRole('menuitem', { name: '删除' }).click();
    await listPage.getByRole('dialog').getByText('无法恢复').waitFor();
    await listPage.locator('.ant-modal-confirm').waitFor();
    await saveScreenshot(listPage, `questionnaire-delete-confirm-${width}`);
    await listPage.locator('.ant-modal-confirm .ant-btn-default').click();
    await listPage.getByRole('button', { name: '“季度服务体验回访”的更多操作' }).click();
    await saveScreenshot(listPage, `questionnaire-more-menu-${width}`);
    }
    await listSession.context.close();
    }

    if (shouldCaptureScreen('editor')) {
      const editorState = { editor: true };
      const editorSession = await createBrowserPage(browser, width, true, () => itemState, editorState);
      const editorPage = editorSession.page;
      editorPage.on('pageerror', error => console.error(`Editor browser error at ${width}px: ${error.message}`));
      await editorPage.goto(`${baseUrl}/#/editor/1`);
      await editorPage.getByRole('tab', { name: '填写页' }).waitFor();
      await editorPage.locator('.component-wrapper[data-id="q1"]').waitFor();

      for (const [tab, name] of [['欢迎页', 'welcome'], ['填写页', 'fill'], ['结束页', 'end']]) {
        await editorPage.getByRole('tab', { name: tab }).click();
        await editorPage.waitForTimeout(180);
        await saveScreenshot(editorPage, `editor-${name}-${width}`);
      }
      await editorPage.getByRole('tab', { name: '填写页' }).click();
      await editorPage.locator('.component-wrapper[data-id="q1"]').click();
      await editorPage.waitForTimeout(150);
      await editorPage.locator('.editor-selection-toolbar').waitFor({ state: 'visible' });
      await saveScreenshot(editorPage, `editor-typical-${width}`, width === 1440 ? path.join(references, '01-editor.png') : null);
      visualChecks.push({ screen: 'editor', ...(await editorPage.evaluate(script => eval(script), visualScript)) });
      await saveScreenshot(editorPage, `editor-selected-question-toolbar-${width}`);
      await editorPage.getByRole('combobox', { name: '答题线' }).click();
      await editorPage.locator('.ant-select-dropdown:visible').waitFor();
      await saveScreenshot(editorPage, `editor-answer-line-dropdown-${width}`);
      await editorPage.keyboard.press('Escape');
      await editorPage.getByRole('combobox', { name: '答题线' }).click();
      await editorPage.getByText('补充意见', { exact: true, selector: '.ant-select-item-option-content' }).click();
      await editorPage.getByRole('button', { name: '支线操作' }).click();
      await editorPage.getByRole('menuitem', { name: '重命名支线' }).waitFor();
      await saveScreenshot(editorPage, `editor-branch-menu-${width}`);
      await editorPage.keyboard.press('Escape');
      await editorPage.getByRole('button', { name: 'AI 生成草稿' }).click();
      await editorPage.getByRole('dialog', { name: 'AI 生成草稿' }).waitFor();
      await saveScreenshot(editorPage, `editor-ai-draft-dialog-${width}`);
      await editorPage.locator('.ai-draft-actions button').first().click();

      editorState.holdSave = true;
      await editorPage.getByRole('button', { name: '保存草稿' }).click();
      await editorPage.locator('.ant-btn-loading').first().waitFor();
      await saveScreenshot(editorPage, `editor-saving-${width}`);
      editorState.holdSave = false;
      editorState.releaseSave?.();
      await editorPage.getByText('草稿已保存').waitFor();
      // 保存提示浮在顶栏正中，会盖住居中的发布按钮；截图脚本里直接移掉提示再点发布
      await editorPage.evaluate(() => document.querySelectorAll('.ant-message-notice-wrapper').forEach(node => node.remove()));

      editorState.holdSave = true;
      editorState.holdPublish = true;
      await editorPage.locator('.editor-publish-button').click();
      await editorPage.locator('.ant-btn-loading').first().waitFor();
      await saveScreenshot(editorPage, `editor-publishing-${width}`);
      editorState.holdSave = false;
      editorState.releaseSave?.();
      await editorPage.waitForTimeout(200);
      editorState.holdPublish = false;
      editorState.releasePublish?.();
      await editorSession.context.close();
    }

    if (shouldCaptureScreen('statistics')) {
      const statsSession = await createBrowserPage(browser, width, true, () => itemState, { delayExportForScreenshot: true });
      const statsPage = statsSession.page;
      statsPage.on('pageerror', error => console.error(`Statistics browser error at ${width}px: ${error.message}`));
      await statsPage.goto(`${baseUrl}/#/statistics/1`);
      await statsPage.getByText('匹配 120 / 全部 120 份').waitFor();
      if (process.argv.includes('--baseline')) await saveScreenshot(statsPage, `statistics-before-${width}`);
      visualChecks.push({ screen: 'statistics', ...(await statsPage.evaluate(script => eval(script), visualScript)) });
      await statsPage.locator('.statistics-filter-controls .ant-select').nth(2).click();
      await statsPage.locator('.ant-select-dropdown:visible').waitFor();
      await statsPage.locator('.ant-select-dropdown:visible .ant-select-item-option-content').filter({ hasText: /^一般$/ }).click();
      await statsPage.getByRole('button', { name: '添加条件' }).click();
      await statsPage.getByText(/匹配 24 \/ 全部 120 份/).waitFor();
      await statsPage.getByRole('heading', { name: '题目列表' }).waitFor();
      await saveScreenshot(statsPage, `statistics-typical-${width}`);
      await saveScreenshot(statsPage, `statistics-filter-expanded-${width}`);
      await statsPage.getByRole('tab', { name: '结果统计' }).click();
      await statsPage.getByText('按当前已发布规则计算').waitFor();
      await saveScreenshot(statsPage, `statistics-results-${width}`);
      await statsPage.getByRole('button', { name: '其余 3 条规则' }).click();
      await statsPage.getByRole('row', { name: /待进一步了解/ }).waitFor();
      await saveScreenshot(statsPage, `statistics-results-expanded-${width}`);
      await statsPage.getByRole('tab', { name: /提交明细/ }).click();
      await statsPage.getByRole('button', { name: '导出 Excel' }).waitFor();
      const submissionTableScroll = await statsPage.locator('.statistics-submissions-table .ant-table-content').evaluate(element => ({
        clientWidth: element.clientWidth,
        scrollWidth: element.scrollWidth,
        overflowX: getComputedStyle(element).overflowX,
      }));
      if (width === 390 && submissionTableScroll.scrollWidth <= submissionTableScroll.clientWidth + 1) {
        throw new Error('390px 提交明细表没有自己的横向滚动空间');
      }
      visualChecks.push({
        screen: 'statistics-submissions',
        ...(await statsPage.evaluate(script => eval(script), visualScript)),
        submissionTableScroll,
      });
      await saveScreenshot(statsPage, `statistics-submissions-${width}`);
      await statsPage.getByRole('button', { name: '清空' }).click();
      await statsPage.getByText('匹配 120 / 全部 120 份').waitFor();
      const exportButton = statsPage.getByRole('button', { name: '导出 Excel' });
      if (await exportButton.isDisabled()) throw new Error('导出按钮在清空筛选后仍处于禁用状态');
      await exportButton.click();
      await statsPage.locator('.ant-btn-loading').waitFor();
      await saveScreenshot(statsPage, `statistics-exporting-${width}`);
      await statsSession.context.close();

      const emptySession = await createBrowserPage(browser, width, true, () => itemState, { emptyStatistics: true });
      const emptyPage = emptySession.page;
      await emptyPage.goto(`${baseUrl}/#/statistics/1`);
      await emptyPage.getByText('匹配 0 / 全部 0 份').waitFor();
      await emptyPage.getByRole('tab', { name: /提交明细/ }).click();
      await emptyPage.getByText('该问卷暂无答卷').waitFor();
      await saveScreenshot(emptyPage, `statistics-empty-${width}`);
      await emptySession.context.close();
    }

    if (shouldCaptureScreen('release')) {
      const releaseSession = await createBrowserPage(browser, width, true, () => itemState);
      const releasePage = releaseSession.page;
      releasePage.on('pageerror', error => console.error(`Release browser error at ${width}px: ${error.message}`));
      await releasePage.route('**/submit/42', route => route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
          *{box-sizing:border-box}body{margin:0;padding:30px;background:#f5f8fc;color:#17212f;font:15px/1.6 'Microsoft YaHei',sans-serif}
          main{max-width:520px;margin:auto;padding:28px;border:1px solid #e8edf3;border-radius:16px;background:#fff}
          .badge{display:inline-flex;padding:4px 10px;border-radius:20px;background:#e8f3ff;color:#126acb;font-size:12px;font-weight:700}
          h1{margin:14px 0 8px;font-size:24px}p{margin:0;color:#59697b}.question{margin-top:22px;padding:18px;border:1px solid #e8edf3;border-radius:10px}
          h2{margin:0 0 14px;font-size:16px}.choice{margin-top:9px;padding:10px 12px;border:1px solid #e8edf3;border-radius:8px;color:#59697b}
          .choice.selected{border-color:#0958d9;background:#eaf3ff;color:#0958d9}.start{margin-top:20px;padding:12px;border-radius:8px;background:#0958d9;color:#fff;text-align:center;font-weight:700}
        </style><main><span class="badge">收集中</span><h1>季度服务体验回访</h1><p>请结合最近一次使用体验完成问卷，预计需要 4 分钟。</p>
          <section class="question"><h2>您平均每周创建几份问卷？</h2><div class="choice">不到 1 份</div><div class="choice selected">1–3 份</div><div class="choice">4–6 份</div><div class="choice">7 份以上</div></section>
          <section class="question"><h2>哪一步最需要改进？</h2><div class="choice">调整题目顺序</div></section><div class="start">开始答题</div></main></html>`,
      }));
      await releasePage.goto(`${baseUrl}/#/release/42`);
      await releasePage.getByRole('heading', { name: '发布结果' }).waitFor();
      await releasePage.getByRole('link', { name: /公开问卷链接/ }).waitFor();
      await releasePage.locator('.release-qr-frame canvas, .release-qr-frame svg').waitFor();
      visualChecks.push({ screen: 'release', ...(await releasePage.evaluate(script => eval(script), visualScript)) });
      await saveScreenshot(releasePage, `release-typical-${width}`);
      await releaseSession.context.close();
    }

    if (shouldCaptureScreen('profile')) {
      const emptyProfileSession = await createBrowserPage(browser, width, true, () => itemState);
      const emptyProfilePage = emptyProfileSession.page;
      emptyProfilePage.on('pageerror', error => console.error(`Profile browser error at ${width}px: ${error.message}`));
      await emptyProfilePage.goto(`${baseUrl}/#/profile`);
      await emptyProfilePage.getByRole('heading', { name: '个人资料' }).waitFor();
      await emptyProfilePage.locator('.profile-username strong').getByText('林知夏').waitFor();
      visualChecks.push({ screen: 'profile', ...(await emptyProfilePage.evaluate(script => eval(script), visualScript)) });
      await saveScreenshot(emptyProfilePage, `profile-no-avatar-${width}`);
      await emptyProfileSession.context.close();

      const avatarSession = await createBrowserPage(browser, width, true, () => itemState, { profileAvatar });
      const avatarPage = avatarSession.page;
      await avatarPage.goto(`${baseUrl}/#/profile`);
      await avatarPage.locator('.profile-username strong').getByText('林知夏').waitFor();
      await saveScreenshot(avatarPage, `profile-with-avatar-${width}`);
      await avatarSession.context.close();

      const uploadOptions = { profileAvatar, holdProfileUpload: true };
      const uploadSession = await createBrowserPage(browser, width, true, () => itemState, uploadOptions);
      const uploadPage = uploadSession.page;
      await uploadPage.goto(`${baseUrl}/#/profile`);
      await uploadPage.locator('.profile-username strong').getByText('林知夏').waitFor();
      await uploadPage.locator('input[type="file"]').setInputFiles({
        name: 'profile-avatar.png',
        mimeType: 'image/png',
        buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aK6sAAAAASUVORK5CYII=', 'base64'),
      });
      await uploadPage.getByRole('status').getByText('正在上传').waitFor();
      await saveScreenshot(uploadPage, `profile-uploading-${width}`);
      uploadOptions.holdProfileUpload = false;
      uploadOptions.releaseProfileUpload?.();
      await uploadPage.getByText('头像保存成功').waitFor();
      await uploadSession.context.close();

      const failedUploadSession = await createBrowserPage(browser, width, true, () => itemState, { profileAvatar, failProfileUpload: true });
      const failedUploadPage = failedUploadSession.page;
      await failedUploadPage.goto(`${baseUrl}/#/profile`);
      await failedUploadPage.locator('.profile-username strong').getByText('林知夏').waitFor();
      await failedUploadPage.locator('input[type="file"]').setInputFiles({
        name: 'profile-avatar.png',
        mimeType: 'image/png',
        buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aK6sAAAAASUVORK5CYII=', 'base64'),
      });
      await failedUploadPage.locator('.profile-upload-error').waitFor();
      await failedUploadPage.locator('.ant-message-notice').waitFor({ state: 'hidden' });
      await saveScreenshot(failedUploadPage, `profile-upload-error-${width}`);
      await failedUploadSession.context.close();
    }

    if (shouldCaptureScreen('preview')) {
      const previewSession = await createBrowserPage(browser, width, true, () => itemState, { editor: true, preview: true });
      const previewPage = previewSession.page;
      previewPage.on('pageerror', error => console.error(`Preview browser error at ${width}px: ${error.message}`));
      await previewPage.goto(`${baseUrl}/#/preview/1`);
      await previewPage.getByRole('button', { name: '开始答题' }).waitFor();
      await saveScreenshot(previewPage, `preview-welcome-${width}`);
      visualChecks.push({ screen: 'preview', ...(await previewPage.evaluate(script => eval(script), visualScript)) });
      await previewPage.getByRole('button', { name: '开始答题' }).click();
      await previewPage.getByRole('button', { name: '提交问卷' }).waitFor();
      await previewPage.evaluate(() => {
        window.scrollTo(0, 0);
        document.querySelector('.preview-direction-one')?.scrollTo(0, 0);
        document.querySelectorAll('.preview-direction-one *').forEach(element => element.scrollTo?.(0, 0));
        document.activeElement instanceof HTMLElement && document.activeElement.blur();
      });
      await saveScreenshot(previewPage, `preview-filling-${width}`);
      await previewPage.getByRole('button', { name: '提交问卷' }).click();
      await previewPage.getByText('感谢您的参与，意见已记录。').waitFor();
      await saveScreenshot(previewPage, `preview-submission-success-${width}`);
      await previewSession.context.close();

      const stepSession = await createBrowserPage(browser, width, true, () => itemState, { editor: true, preview: true, stepwise: true });
      const stepPage = stepSession.page;
      await stepPage.goto(`${baseUrl}/#/preview/1`);
      await stepPage.getByRole('button', { name: '开始答题' }).click();
      await stepPage.getByText(/第 1 题/).waitFor();
      await saveScreenshot(stepPage, `preview-stepwise-${width}`);
      await stepSession.context.close();
    }
  }

  if (shouldBuildConsistency) {
    const consistencyFiles = [
      { label: 'LC-017 问卷列表', path: path.join(outputDirectory, 'questionnaires-typical-1440.png') },
      { label: 'LC-019 统计', path: path.join(outputDirectory, 'statistics-typical-1440.png') },
      { label: 'LC-019 发布结果', path: path.join(outputDirectory, 'release-typical-1440.png') },
      { label: 'LC-019 个人资料', path: path.join(outputDirectory, 'profile-no-avatar-1440.png') },
      ...[1440, 1024].flatMap(width => [
        ['编辑器典型填写与选中题', `editor-typical-${width}.png`],
        ['编辑器欢迎页', `editor-welcome-${width}.png`],
        ['编辑器填写页', `editor-fill-${width}.png`],
        ['编辑器结束页', `editor-end-${width}.png`],
        ['选中题工具条', `editor-selected-question-toolbar-${width}.png`],
        ['答题线下拉', `editor-answer-line-dropdown-${width}.png`],
        ['支线操作菜单', `editor-branch-menu-${width}.png`],
        ['AI 生成草稿弹窗', `editor-ai-draft-dialog-${width}.png`],
        ['保存中', `editor-saving-${width}.png`],
        ['发布中', `editor-publishing-${width}.png`],
        ['预览欢迎页', `preview-welcome-${width}.png`],
        ['预览填写中', `preview-filling-${width}.png`],
        ['预览逐题模式', `preview-stepwise-${width}.png`],
        ['预览提交成功', `preview-submission-success-${width}.png`],
      ].map(([label, filename]) => ({ label: `${label} · ${width}`, path: path.join(outputDirectory, filename) }))),
    ];
    const cards = await Promise.all(consistencyFiles.map(async ({ label, path: imagePath }) => {
      const image = await readFile(imagePath);
      return `<figure><figcaption>${label}</figcaption><img src="data:image/png;base64,${image.toString('base64')}"></figure>`;
    }));
    const sheetPage = await browser.newPage({ viewport: { width: 1800, height: 1100 } });
    await sheetPage.setContent(`<style>body{margin:0;padding:16px;background:#e8edf3;font:14px Arial,sans-serif}main{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}figure{margin:0;padding:10px;background:#fff;min-width:0}figcaption{min-height:32px;font-weight:600}img{display:block;width:100%;height:auto}</style><main>${cards.join('')}</main>`);
    await sheetPage.screenshot({ path: path.join(outputDirectory, 'consistency-overview.png'), fullPage: true });
    await sheetPage.close();

    if (widths.includes(390)) {
      const mobileConsistencyFiles = [
        { label: 'LC-017 问卷列表 · 390', path: path.join(outputDirectory, 'questionnaires-typical-390.png') },
        { label: 'LC-018 编辑器 · 390', path: path.join(outputDirectory, 'editor-typical-390.png') },
        { label: 'LC-018 管理端预览 · 390', path: path.join(outputDirectory, 'preview-welcome-390.png') },
        { label: 'LC-019 统计 · 390', path: path.join(outputDirectory, 'statistics-typical-390.png') },
        { label: 'LC-019 发布结果 · 390', path: path.join(outputDirectory, 'release-typical-390.png') },
        { label: 'LC-019 个人资料 · 390', path: path.join(outputDirectory, 'profile-no-avatar-390.png') },
      ];
      const mobileCards = await Promise.all(mobileConsistencyFiles.map(async ({ label, path: imagePath }) => {
        const image = await readFile(imagePath);
        return `<figure><figcaption>${label}</figcaption><img src="data:image/png;base64,${image.toString('base64')}"></figure>`;
      }));
      const mobileSheetPage = await browser.newPage({ viewport: { width: 1500, height: 1100 } });
      await mobileSheetPage.setContent(`<style>body{margin:0;padding:16px;background:#e8edf3;font:14px Arial,sans-serif}main{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}figure{margin:0;padding:10px;background:#fff;min-width:0}figcaption{min-height:32px;font-weight:600}img{display:block;width:100%;height:auto}</style><main>${mobileCards.join('')}</main>`);
      await mobileSheetPage.screenshot({ path: path.join(outputDirectory, 'consistency-overview-mobile.png'), fullPage: true });
      await mobileSheetPage.close();
    }
  }

  const visualCheckOutput = JSON.stringify({ palette, checks: visualChecks }, null, 2);
  await import('node:fs/promises').then(({ writeFile }) => Promise.all([
    writeFile(path.join(outputDirectory, 'visual-check.json'), visualCheckOutput),
    writeFile(path.join(outputDirectory, `visual-check-${selectedScreens?.join('-') ?? 'all'}.json`), visualCheckOutput),
  ]));
  console.log(`Saved UI screenshots and visual checks to ${outputDirectory}`);
} finally {
  await browser?.close();
  if (server.exitCode === null) {
    server.kill();
    await new Promise(resolve => server.once('exit', resolve));
  }
}
