# 编辑器与管理端预览方向 01 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：无
- 阻塞：无
- 下一步：无，归档完成。

Preflight：改 `packages/client/src/pages/editor*`、编辑器页面级样式、既有截图脚本和相应测试；不动共享变量、共享组件、管理端其他页面与发布端。编辑器典型数据采用 9 题混合题型、含一条支线、启用欢迎页和结束页，并选中一题；开发 Vite 由截图脚本按项目约定启动。

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | 编辑器方向 01 与逐状态截图 | `done` | AC-01：截图、测试与逐页证据 |
| T02 | 管理端预览方向 01 与逐状态截图 | `done` | AC-02：截图、测试与逐页证据 |
| T03 | 一致性检查、视觉盲评与最终代码审查 | `done` | AC-03、AC-04：视口检查、拼图比对、盲评、全量机器门与独立审查 |

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| T01 / AC-01 | `passed` | `node packages/client/scripts/visual-screenshots.mjs --only editor --widths 1440,1024`；`pnpm --filter @lowcode/client exec vitest run src/pages/editor/EditorLifecycleTabs.test.tsx src/pages/editor/EditorBranchControls.test.tsx src/pages/editor/header/Right.test.tsx`；`python scripts/gate.py client-lint` | `docs/work/LC-018-editor-preview-direction-01/evidence/screenshots/` | 1440、1024 两档已截图，方向 01 典型填写态并排对照。保留三个页签、题目工具条、答题线下拉、支线菜单、AI 草稿弹窗、保存中与发布中。1024 的 `hiddenInScroll` 为 0。`offPalette` 报告来自展示问卷自身 ocean 主题（如 `#EAF4FF`、`#335577`）及控件图标黑色，使用 `@lowcode/share` 问卷主题与共享组件渲染，按范围限制登记交接，不改变量或共享组件。测试 3 文件 25 项通过，lint 门通过。 |
| T02 / AC-02 | `passed` | `pnpm --filter @lowcode/client visual:screenshots --only editor,preview --widths 1440,1024`；`pnpm --filter @lowcode/client exec vitest run src/pages/editor/EditorPreviewLifecycle.test.tsx`；`python scripts/gate.py client-lint` | `docs/work/LC-018-editor-preview-direction-01/evidence/screenshots/` | 当前代码重出编辑器与预览两页截图及一致性拼图；预览欢迎、填写中、逐题模式、提交成功四态均有 1440/1024 图，编辑器原有状态同步重出。预览生命周期测试 1 文件 5 项通过，client-lint 通过。AC-03 检查的 1440/1024 页面级横向滚动、裁切、重叠、标题字重、字体加载、触控目标均无报告；编辑器和预览 `hiddenInScroll` 均为 0。编辑器三栏各自滚动是方向 01 设计，截图中未发现需横向滚动才能操作的控件。`offPalette` 仅为问卷自身 ocean 主题色和共享图标 `#000000`，见视觉检查 JSON，依赖共享主题/控件，本单元不改。 |
| T03 / AC-03、AC-04 | `passed` | `pnpm --filter @lowcode/client visual:screenshots --only editor,preview --widths 1440,1024` | `docs/work/LC-018-editor-preview-direction-01/evidence/screenshots/visual-check-editor-preview.json`；`docs/work/LC-018-editor-preview-direction-01/evidence/screenshots/consistency-overview.png`；`.visual/client/review.md` | 1440、1024 的编辑器和预览检查均无页面横向滚动、裁切文字、重叠、标题字重/字体加载或触控目标问题，`hiddenInScroll` 为 0；组件列与画布/属性列的垂直独立滚动属于方向设计。`offPalette` 分别 19/4 项，来源为问卷 ocean 主题色和 AntD 图标黑色，依赖共享问卷主题/控件，未改变量或共享组件。总览图将 LC-017 列表与两页 1440/1024 状态并排：工作区预览沿用固定导航与白底/浅蓝选中态；编辑器使用 R11 合并顶栏和三栏工作区；列表「新建」、编辑器「发布」、预览「开始答题」均使用主蓝；卡片、边框、圆角与间距沿用同一变量体系。1024 下预览框保持在内容区内，编辑器保持三栏且组件库改单列以保证原名完整，页面无横向滚动。盲评第一轮的预览主操作不可见、工具条越入属性栏已修复；第二轮确认无「挡使用」或「难看」项，并指出组件名换行和复选题选项缺失，现已分别单列组件库、补正截图数据契约。 |
| T03 / 最终代码审查 | `passed` | 独立 Subagent 按 `docs/howto/final-review.md` 审查完整差异并复核两条 finding；`pnpm --filter @lowcode/client exec vitest run src/pages/editor/EditorLifecycleTabs.test.tsx src/pages/editor/EditorBranchControls.test.tsx src/pages/editor/header/Right.test.tsx src/pages/editor/EditorPreviewLifecycle.test.tsx`；`python scripts/gate.py client-lint`；`python scripts/validate_docs.py`；`python scripts/gate.py` | `docs/work/LC-018-editor-preview-direction-01/plan.md` | 独立审查发现的新增预览文案与部分截图拼图条件均已修复并复核关闭；AC-04 对照记录可核验。认证/授权、越权、并发、数据序列化、迁移、敏感日志失败域不适用；无结构膨胀、重复逻辑或未覆盖的失败路径。页面测试 4 文件 30 项通过；client-lint 通过；文档校验 0 问题；全量机器门 8 项全部通过（docs、workflow-tests、share-build、client-lint、client-build、server-build、server-test、release-build）。 |

## 回修

| 日期 | 用户原话 | 状态 | 改动或去向 | 提交 |
| --- | --- | --- | --- | --- |
