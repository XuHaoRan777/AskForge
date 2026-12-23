# 品牌主题套装 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：无
- 阻塞：无。
- 已交付：三套品牌主题、素材与欢迎语编辑、预览和发布快照及旧问卷兼容；提交包含 LC-004。
- 下一步：无，已随 LC-004～LC-008 接力线归档。

Preflight：确认 dev-environment 登记的现有启动入口与配置可用，核对 Page、内容验证与公开投影的实际字段；只读记录本机非生产库 page 行数和待加列状态。`7f9aac1` 已取消各包 `.env.development` 的 Git 跟踪，本地文件保留；不再构成阻塞。管理端既有 lint 基线为 18 个错误、11 个警告，先保持 ESLint 规则不变并修复基线，完成后继续 T01。只用本任务问卷与素材验收并在 done 前清理，不改既有用户问卷；本地非生产开发库迁移已由本次用户授权，服务器与生产操作不在范围内。

预检修复记录：保持产品行为和 ESLint 检查规则，仅修复既有 lint 违规；通过后继续功能任务。`T01` 从 `2026-11-09` 开始。

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | 定义共享主题契约与发布快照列 | `done` | 无，机器门；theme 结构、token、page.theme 与新迁移，对应 AC-05；share 先构建 |
| T02 | 创建者选主题并保存、复制、发布 | `done` | AC-01、02：三套主题、素材编辑及草稿/发布回读的独立 Agent 行为证据 |
| T03 | 在预览与发布页统一呈现并兼容旧问卷 | `done` | AC-03、04、05：桌面/窄屏实际页面、缺图/旧数据、非法配置拒绝、草稿隔离、已发布主题快照与迁移证据 |
| T04 | 最终代码审查 | `done` | 受影响模块机器门各一次、涉及的当前事实同步；独立上下文按 docs/howto/final-review.md 审完整 diff 与证据 |

## 验证与接力

类型与组件调整遵循 [share-build.md](../../howto/share-build.md)，先 share 再依赖包。任务内使用仓库现有设施取 AC 证据；视觉截图只用于对应 AC，记清路由、主题和值。全部通过后提交推送、清理本任务数据与进程，保持 verified/active，按 [接力入口](../../howto/showcase-relay.md) 创建 LC-005 本地会话。

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| Preflight | `passed` | `pnpm --filter @lowcode/client lint`; `pnpm --filter @lowcode/client build`; `python scripts/validate_docs.py` | `packages/client/src/components/lowCodeComponents/utils/attributeExport.ts`; `packages/client/src/components/lowCodeComponents/utils/components.tsx`; `packages/client/src/components/lowCodeComponents/lwoCodeSelect/SelectComponentProps.tsx`; `packages/client/src/components/lowCodeComponents/utils/ossFileComponents.tsx`; `packages/client/src/pages/editor/EditorCanvas.tsx`; `packages/client/src/pages/editor/componentTool/ComponentToolbar.tsx`; `packages/client/src/pages/editor/leftPanel/ComponentList.tsx`; `packages/client/src/pages/editor/componentRenderer.tsx`; `packages/client/src/utils/request.ts` | lint 基线 18 errors、11 warnings 修复为 0/0；保持检查规则与产品行为，使用共享类型并修正依赖/无效表达式。`7f9aac1` 已取消各包开发环境文件跟踪，配置本地保留。客户端构建通过，仍有既有 500 kB chunk 提示。 |
| T01 | `passed` | `pnpm --filter @lowcode/share build`; `pnpm --filter @lowcode/server exec tsc --noEmit` | `packages/share/src/utils/questionnaireTheme.ts`; `packages/server/src/low-code/entities/low-code.eneity.ts` | 共享契约、解析与 token 构建通过，类型检查通过；迁移与兼容行为的独立证据合并在 T03。 |
| T02 | `passed` | `node --env-file=.env.development --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand questionnaire-theme.spec.ts -t 'AC-01/02'`; Chrome 实际页面独立验收；现有 TypeORM 实体事务精确清理 | `packages/server/src/low-code/questionnaire-theme.spec.ts` | 独立 Agent：1 suite/1 test passed，三套完整字段保存、重进回读、复制与发布均通过；6 份测试问卷及关联数据清零。用户登录后，`/editor/133`、`/preview/133` 三套即时切换：default/ocean/warm 背景分别 rgb(241,245,249)/rgb(234,244,255)/rgb(255,243,232)，两图 naturalWidth>0，欢迎语可见；资源按钮打开既有选择弹窗，未操作原资源。保存重进仍为 ocean，复制品 `/editor/134` 字段与图片保留，发布进入 `/release/133` 且列表收集中；公开页留 T03。133/134 任务欢迎语与零答卷核对后事务删除，两 ID 的 page/component/component_data 均为 0，连接关闭。截图仅工具观察，未声称存在文件。 |

| T03 | `passed` | `node --env-file=.env.development --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand questionnaire-theme.spec.ts -t AC-05`; 同命令 `-t 'AC-04/05'`; Chrome 独立实际页面；`pnpm --filter @lowcode/share build`; `pnpm --filter @lowcode/release typecheck` | `packages/server/src/migrations/2026-11-09-questionnaire-theme.sql`; `packages/server/src/low-code/questionnaire-theme.spec.ts`; `packages/share/src/components/QuestionnaireThemeFrame.tsx`; `packages/release/src/components/ComponentRender.tsx` | AC03/04/05：预检 page=7、无 theme 列，新迁移与重放通过且旧行 NULL/行数不变。独立 Agent 正式测试 1 suite/1 test passed，非法 preset/字段类型保存发布拒绝且保留原草稿，账号/问卷/草稿与发布隔离，答卷保护、旧缺 theme 默认通过，afterAll 清零。`/submit/137` 桌面2048×1018和375×812，两图加载、暖色按钮 rgb(185,81,38)，窄屏 clientWidth=scrollWidth=375，输入/提交边界内且填写成功；`/submit/138` 默认无素材也提交成功。`/submit/139` 失效图片首屏未隐藏，挂载 ref 修复并重建 share 后首轮复验两图 display:none、375无溢出且输入可用；137正常图仍显示。主 Agent 核对任务标识及答卷数1/1/0后事务清理137/138/139，page/component/component_data均0，全库page回到7，连接关闭。截图仅工具输出。 |
| T04 | `passed` | `pnpm --filter @lowcode/share build`; `pnpm --filter @lowcode/client lint`; `pnpm --filter @lowcode/client build`; `pnpm --filter @lowcode/server build`; `pnpm --filter @lowcode/server test --runInBand`; `pnpm --filter @lowcode/release build`; `python scripts/validate_docs.py`; `python -m unittest discover -s scripts/tests -t .` | `docs/specs/frontend.md`; `docs/specs/questionnaire-design.md`; `docs/specs/backend.md`; `scripts/workflow.conf` | 受影响模块机器门通过；server 测试 5 suites/22 tests passed，另 2 suites/25 tests 因未加载开发配置跳过，数据库专项已在 T02/T03 实库执行。文档脚本测试 77 项通过；客户端构建有既有 chunk 大小提示。独立最终审查另行记录。 |
| T04 审查 | `passed` | 独立 Agent 按 `docs/howto/final-review.md` 审查完整差异并复核 finding；`pnpm --filter @lowcode/client lint`; `pnpm --filter @lowcode/client exec tsc --noEmit` | `packages/client/src/pages/editor/componentTool/ComponentToolbar.tsx` | 发现主题内容变化后工具栏位置过期，修复后 lint 和类型检查通过，独立审查者静态复核通过；其余失败域无可操作 finding。 |

## 回修

| 日期 | 反馈 | 改动 | 提交 |
| --- | --- | --- | --- |

## 决策与偏差

- 当前 page.published 是布尔标记，不是 JSON 快照；主题草稿复用 draft JSON，发布主题必须经 AC-05 的独立列持久化，避免未发布修改影响访问者。
- T02 首次实页验收在 `/editor/133` 发现 `React is not defined`：share 的 JSX 输出使用 React.createElement，新 frame 缺少运行时导入。补齐导入后先重建 share，再让独立 Agent 复验该问卷；构建通过不作为页面通过证据。
- T03 图片失效实页观察发现 SSR 首屏错误图片已 complete/naturalWidth=0，却未触发隐藏；假设图片失败早于 hydration 的 onError 绑定。共享图片 ref 补首次挂载检查，先重建 share，再仅复验缺图与正常图片分支。
- T04 独立审查发现选中组件后主题内容或图片加载会改变布局，工具栏位置可能过期；监听画布主题区的尺寸与内容变化并重新定位，管理端 lint 通过，复核该 finding。
