# 管理端设计规范

更新：2026-12-02

## 方向

宣传入口采用方向 01「蓝色画板」的中央问卷样本与左文右画面；工作区采用固定左侧导航、顶栏和紧凑问卷表格。（用户确认）

## 品牌资产（不动）

- 主色为方向 01 的蓝色，选中态使用浅蓝底，辅助强调使用亮蓝。（用户确认）
- 宣传页标题使用文楷字族，工作区和正文使用 Source Sans 3 与 Microsoft YaHei。（用户确认）

## 语义角色

变量在 `packages/client/src/assets/base.css`，Ant Design 映射在 `packages/client/src/App.tsx`。

- `--lc-primary`：主要操作和当前位置。状态颜色使用独立状态角色。（Agent 推断）
- `--lc-selection`：导航当前位置和选中内容的浅色背景。（用户确认）
- `--lc-accent`：辅助强调与键盘焦点环。（Agent 推断）
- `--lc-ink`、`--lc-muted`、`--lc-subtle`：标题/正文、次级说明、低优先级标签。（Agent 推断）
- `--lc-line`、`--lc-line-soft`：主要分隔和表格细分隔。（Agent 推断）
- `--lc-surface`、`--lc-canvas`、`--lc-surface-soft`：页面、面板和柔和内容底。（用户确认）
- 字体：展示标题使用 `--lc-font-display`；工作区、表格、正文与组件使用 `--lc-font-body`。页面标题高于正文，说明文字使用次级颜色。（用户确认）
- 字号：正文层级使用 `--lc-font-size-*` 字号角色，落地页标题使用文楷变量。（用户确认）
- 间距：使用 `--lc-space-*` 的递增档位，不在新增页面重复造间距尺度。（Agent 推断）
- 形状：输入和按钮用 `--lc-radius-control`，信息面板用 `--lc-radius-panel`，宣传样本用 `--lc-radius-card`。（Agent 推断）
- 阴影：内容卡片和认证弹窗分别使用 `--lc-shadow-card`、`--lc-shadow-modal`。（Agent 推断）
- 动效：组件使用 `--lc-motion-fast` 或 `--lc-motion-normal`，尊重减少动态效果偏好。（用户确认）

## 可用组件

- Ant Design 6.6.6、@ant-design/icons 6.3.4 与项目现有 Tailwind 4。主题入口为 `packages/client/src/App.tsx`，共享视觉变量为 `packages/client/src/assets/base.css`。（用户确认）
- `packages/client/src/components/PageShell.tsx`：工作区固定导航和内容框架；窄屏使用同一导航抽屉。
- `packages/client/src/components/ManagementHeader.tsx`、`packages/client/src/components/HeaderBar.tsx`、`packages/client/src/components/UserMenu.tsx`：工作区顶栏、标题和账户菜单。
- `packages/client/src/components/QuestionnaireStatus.tsx`：问卷列表五种收集状态标签。
- `packages/client/src/pages/loginOrRegister.tsx`：共享登录/注册弹窗，复用既有表单、字段和校验。
- `packages/client/src/pages/questionnaires.tsx`：列表结构与问卷操作的样板实现。

## 样板页面

- `packages/client/src/pages/questionnaires.tsx`：方向 01 的工作区样板，状态与操作以此处实现为准。（用户确认）
- `packages/client/src/pages/landing.tsx`：方向 01 的宣传页样板，沿用文楷展示标题和现有能力说明。（用户确认）
- `packages/client/src/pages/loginOrRegister.tsx`：方向 01 的认证弹窗样板，复用既有表单和认证行为。（用户确认）

## 视觉截图工具

- 执行命令 pnpm --filter @lowcode/client visual:screenshots 运行 `packages/client/scripts/visual-screenshots.mjs`。依赖本包开发依赖 Playwright 与 Chromium 浏览器；首次准备环境时运行命令 pnpm --filter @lowcode/client exec playwright install chromium。（Agent 推断）
- 脚本在本地启动 Vite，使用浏览器上下文隔离访客与登录态，并拦截管理端 API。问卷演示数据固定为 12 份、覆盖五种收集状态；截图、交互状态与视觉检查默认按 1440、1024、769、767、390 宽度输出。可用 --widths、--height 选择视口和高度，--only 选择 landing、login、register、questionnaires 或 workspace 截图，只执行被选的页面流程，不写服务端数据。（Agent 推断）
- 默认截图产物写入本工作单的 evidence/screenshots 目录。可在命令末尾追加 --output 和目标目录指定输出位置。（Agent 推断）
- 视觉检查从 F:/project/workflow/tool/visual-check.md 提取「三 实现页」脚本；色板从 `packages/client/src/assets/base.css` 的 CSS 变量读取，标题字体使用 `/WenKai|文楷/i`，触控下限为 `0`。（Agent 推断）

## 用户取舍

- 2026-12-02：采用方向 01；宣传页标题为“把想知道的，变成每一份回答”，主操作为“开始使用”。（用户确认）
- 2026-12-02：宣传页用三段现有能力说明补足首屏下方空间；界面不出现“低代码”或“Lowcode”。（用户确认）
- 2026-12-02：问卷列表标题为“我的问卷”，问卷名称可进入编辑；其他非草稿行的“更多”菜单仍保留编辑入口。（用户确认）

## 不要做

- 不在访客页或工作区中承诺当前不存在的业务能力或伪造指标。（用户确认）
- 不新增问卷列表筛选、批量操作或字段。（用户确认）
- 不在未改造页面中声称完成方向 01 的页面迁移。（用户确认）
- 不在用户可见界面显示“低代码”或“Lowcode”。（用户确认）

## 待迁移

- `packages/client/src/pages/editor.tsx`、`packages/client/src/pages/editor/preview.tsx`：编辑器与预览尚未迁移。
- `packages/client/src/pages/statisticsHome.tsx`、`packages/client/src/pages/release.tsx`、`packages/client/src/pages/profile.tsx`：统计、发布结果与个人资料尚未迁移。
