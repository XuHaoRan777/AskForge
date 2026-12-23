# 问卷欢迎页、填写页与结束页 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：无；已归档
- T03～T05 已完成：管理预览和发布端流程已取证；按用户确认清理本轮合成问卷 `id=183` 及其合成答卷，列表恢复为 8 份。生命周期配置持久化与旧主题回落已验证；公开响应移除了结果规则，创建者统计、列表统计入口和手动刷新保留，JWT/归属与答卷保护测试通过。
- 下一步：已归档。

Preflight：受影响模块为 share、管理端、后端公开投影与发布端；后续只读核对旧主题有素材/无素材以及已有答卷的计数，不输出真实答案或素材地址。批准文档提交为 `29fdbb5`，分支 `master`，提交后 `git status --short` 为空。`python scripts/validate_docs.py` 通过（0 个问题）；`python scripts/validate_docs.py --env-keys` 未通过，唯一报告为本地 `deploy/.env` 不存在（不读取文件内容；该检查只覆盖部署模板，不证明本地开发配置或服务可连通）。`git config --get core.hooksPath` 返回 `scripts/hooks`，该目录中 `commit-msg` 文件存在；用 Git for Windows Bash 执行 `bash scripts/hooks/commit-msg <临时样例消息文件>`（内容含 LC-009、LC-010）退出码为 0。项目没有统一服务起停脚本；T01 使用纯共享工具测试，不连接数据库或启动服务。后续如测试需要数据库，先确认其为非生产开发库；不得读取任何 `.env*` 内容，无法确认则停止数据库读写。UI 技能 CLI 的 `npx --yes ui-skills list --category react` 返回 `Error communicating with ui-skills.com: fetch failed`，本地 `frontend-design` 技能已读取，UI 工作按其约束及仓库模式进行。本轮使用现有 JSON，不安排迁移。

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | 先定义最小共享生命周期配置、默认值及旧主题归一化契约 | `done` | 无，机器门；字段逐一指向本规格 AC，改 share 后先构建 |
| T02 | 编辑器三页签、品牌开关、固定布局与文字编辑形成可操作切片 | `done` | AC-01～AC-03；独立 Agent 复核页面证据与代码，无 finding |
| T03 | 管理预览和发布端接通欢迎、填写、提交成功与结束状态 | `done` | AC-04、AC-05；组件机器验证、真实管理预览和发布端页面流程证据通过；独立只读复核无 finding |
| T04 | 打通保存、重进、复制、发布和旧主题读取，拒绝非法配置 | `done` | AC-06～AC-08；既有数据库集成测试扩展后通过，生命周期配置保存/重读/复制/发布、旧主题回落、非法输入拒绝及公开快照隔离通过；独立只读复核无 finding，测试清理通过 |
| T05 | 公开接口移除结果规则，移除编辑器统计按钮并保留创建者结果能力 | `done` | AC-09～AC-11；数据库投影、提交响应、创建者统计、统计刷新、JWT/归属和已有答卷保护验证通过；独立只读复核无 finding |
| T06 | 最终代码审查 | `done` | 受影响包机器门通过；独立只读上下文按 final-review 审查完整差异，七个失败域均无 finding |

每次只推进当前一行；独立 Agent 只验收当前切片，不提前实施下一行、不修改工作流文档，不在各任务重复进行最终代码审查。若仓库设施无法客观验证某条 AC，记录原因并按内核停止，不能擅自改成方式 A 或虚报通过。

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| T01（契约机器门） | `passed` | `pnpm --filter @lowcode/share build`; `pnpm --filter @lowcode/server test -- --runInBand questionnaire-lifecycle-config.spec.ts`; `pnpm --filter @lowcode/server build` | `packages/share/src/utils/questionnaireTheme.ts`; `packages/server/src/low-code/questionnaire-lifecycle-config.spec.ts`; `packages/server/dist` | 共享构建成功；1 suite / 4 tests passed；server build 成功。独立只读 Agent 复核 T01，无 finding。纯函数契约测试覆盖 AC-07/08 子集，不代表这两条 AC 的持久化/发布行为验收完成。 |
| T02（机器与页面证据） | `passed` | `pnpm --filter @lowcode/share build`; `pnpm --filter @lowcode/client test -- --run src/pages/editor/EditorLifecycleTabs.test.tsx`; `pnpm --filter @lowcode/client exec tsc --noEmit`; `pnpm --filter @lowcode/client lint`; `pnpm --filter @lowcode/client build`; Chrome `localhost:3004/#/editor/182`（2048×972、390×844） | `packages/client/src/pages/editor/EditorLifecycleTabs.test.tsx`; `packages/share/src/components/QuestionnaireThemeFrame.tsx`; `packages/client/dist`; `docs/work/LC-009-questionnaire-lifecycle/evidence/t02-welcome-centered-desktop.png`; `docs/work/LC-009-questionnaire-lifecycle/evidence/t02-welcome-cover-desktop.png`; `docs/work/LC-009-questionnaire-lifecycle/evidence/t02-end-centered-desktop.png`; `docs/work/LC-009-questionnaire-lifecycle/evidence/t02-end-card-desktop.png`; `docs/work/LC-009-questionnaire-lifecycle/evidence/t02-welcome-cover-mobile-390x844.png`; `docs/work/LC-009-questionnaire-lifecycle/evidence/t02-end-card-mobile-390x844.png`; `docs/work/LC-009-questionnaire-lifecycle/evidence/t02-cleanup-list-8.png` | share 构建成功；定向测试 1 文件 / 3 项通过（Vitest 输出 6 条 `Could not parse CSS stylesheet` 提示）；client 独立类型检查、lint、build 全通过，build 保留 >500 kB chunk 警告。实际页面：默认选中填写页且关闭的欢迎/结束页不可进入；分别启用后四种布局可切换。关闭当前欢迎/结束页均回到填写页，重新启用后配置保留；开始答题按钮切到填写页。AC-03 缺省欢迎语现在显示既有占位文案“欢迎参与本次问卷”，显式空字符串仍隐藏；无封面回退由定向测试覆盖。独立只读 Agent 看过截图和代码，无 AC finding。窄屏页面内容可读、按钮可操作；编辑器顶栏部分右侧操作被裁切，已记录为本单元之外的体验风险。合成草稿 `id=182` 在用户确认硬删除后清理，列表恢复原有 8 份，截图为清理证据；未改动其他问卷。 |
| T03（机器门） | `passed` | `pnpm --filter @lowcode/share build`; `pnpm --filter @lowcode/client test -- --run src/pages/editor/EditorLifecycleTabs.test.tsx src/pages/editor/EditorPreviewLifecycle.test.tsx src/pages/editor/ReleaseLifecycle.test.tsx`; `pnpm --filter @lowcode/client exec tsc --noEmit`; `pnpm --filter @lowcode/client lint`; `pnpm --filter @lowcode/client build`; `pnpm --filter @lowcode/release typecheck`; `pnpm --filter @lowcode/release build`; `pnpm --filter @lowcode/server test -- --runInBand questionnaire-management.spec.ts --testNamePattern="collection rules without services"` | `packages/client/src/pages/editor/EditorPreviewLifecycle.test.tsx`; `packages/client/src/pages/editor/ReleaseLifecycle.test.tsx`; `packages/release/src/components/ComponentRender.tsx`; `packages/client/dist`; `packages/release/.next` | share 构建、client lint/build/typecheck、release build/typecheck 均通过；3 个 client 测试文件 / 20 项通过，仍有 Ant Design CSS 解析提示；server 状态规则 1 项通过，另 2 项数据库测试按名称过滤跳过，没有连接或写入数据库。测试覆盖两种填写模式、服务端成功确认前不进入结束页、失败后保留步骤和答案并重试、状态查询失败锁定及重载入口、已提交访问、限制状态、纯展示问卷、草稿预览提交与结束页且不写答卷；结果标题/说明不渲染。client 构建保留 >500 kB chunk 警告。|
| T03（页面与数据清理） | `passed` | Chrome `localhost:3004/#/preview/183`、`localhost:3004/#/release/183`、`127.0.0.1:3006/submit/183`；Chrome `localhost:3004/#/questionnaires` 删除 ID 183 后复核列表 | `docs/work/LC-009-questionnaire-lifecycle/evidence/t03-admin-preview-end.png`; `docs/work/LC-009-questionnaire-lifecycle/evidence/t03-release-end.png` | 管理预览欢迎页显示“LC-009 合成流程验收欢迎语”，点击“开始答题”后显示“合成测试问题”，填入合成答案并提交后显示“LC-009 合成流程验收感谢语”；发布端答卷在服务端提交成功后显示同一感谢语，未见结果卡。独立只读 Agent 复核管理预览实现和测试，无 AC-04/05 finding。用户确认后永久删除本轮 `id=183`（含 1 份合成答卷）；列表回到 8 份，`2026/11/11 10:25` 的未命名草稿保留。|
| T04（持久化与校验） | `passed` | `node --env-file=.env.development --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand questionnaire-theme.spec.ts --testNamePattern="preserves all theme fields|reads legacy themes|rejects invalid saved/published themes"`; `pnpm --filter @lowcode/server build`; `pnpm --filter @lowcode/server test -- --runInBand` | `packages/server/src/low-code/questionnaire-theme.spec.ts`; `packages/server/dist` | 数据库定向用例 1 suite / 3 tests passed，迁移用例被名称过滤跳过；结束钩子按测试 owner 删除全部合成问卷及级联组件/答卷并校验无残留。保存、重读、复制、发布保留欢迎/结束配置；旧主题保留原素材并按 AC-07 回落；非法开关、布局、文案和附加字段被拒绝，保存不覆盖原草稿，发布不改变公开快照。独立只读 Agent 无 finding。server build 通过；全量 server test 为 10 suites / 54 tests passed、2 个依赖本地环境套件跳过，35 项按 suite 标记跳过。|
| T05（公开投影、统计入口与权限） | `passed` | `pnpm --filter @lowcode/share build`; `pnpm --filter @lowcode/client test -- --run src/pages/editor/EditorLifecycleTabs.test.tsx src/pages/editor/EditorPreviewLifecycle.test.tsx src/pages/editor/ReleaseLifecycle.test.tsx src/pages/statisticsHome.test.tsx`; `pnpm --filter @lowcode/client exec tsc --noEmit`; `pnpm --filter @lowcode/client lint`; `pnpm --filter @lowcode/client build`; `pnpm --filter @lowcode/server build`; `pnpm --filter @lowcode/server test -- --runInBand`; `pnpm --filter @lowcode/release typecheck`; `pnpm --filter @lowcode/release build`; `node --env-file=.env.development --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand questionnaire-results.spec.ts --testNamePattern="preserves rules in drafts|keeps scoring through copy"`; `node --env-file=.env.development --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand low-code.integration.spec.ts --testNamePattern="returns only the requested owner questionnaire statistics"`; `node --env-file=.env.development --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand questionnaire-management.spec.ts --testNamePattern="stores two independent drafts"`; `node --env-file=.env.development --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand low-code.controller.spec.ts --testNamePattern="requires a JWT guard|rejects anonymous, invalid and expired sessions"` | `packages/share/src/types/entity/questionnaire.ts`; `packages/server/src/low-code/low-code.service.ts`; `packages/server/src/low-code/questionnaire-results.spec.ts`; `packages/client/src/pages/editor/header/Right.tsx`; `packages/client/src/pages/questionnaires.tsx`; `packages/client/src/pages/statisticsHome.test.tsx`; `packages/server/dist`; `packages/client/dist`; `packages/release/.next` | share build 通过。client 4 文件 / 32 tests passed，lint、类型检查、build 通过（保留既有 >500 kB chunk 警告）；release 类型检查/build 通过；server build 通过，全量测试 10 suites / 54 tests passed，2 个依赖开发配置的 suites / 35 tests 默认跳过。开发数据库定向测试：结果规则投影/提交响应 2 项、统计归属 1 项、问卷归属与答卷保护 1 项通过；controller JWT metadata 与匿名、非法、过期 JWT HTTP 拒绝 15 项通过。各数据库测试在 afterAll 清理并核对合成记录，无残留。公开问卷 JSON 不含 `resultConfig`，创建者 statistics 仍能按已发布规则重算；提交响应仅 `{ data, msg }`；列表统计入口、统计路由和手动刷新保留，编辑器右侧统计入口已移除。独立只读 Agent 无 finding。|
| T06（最终代码审查） | `passed` | 独立只读 Agent 按 `docs/howto/final-review.md` 审查本单元完整工作区差异 | `docs/work/LC-009-questionnaire-lifecycle/plan.md`; `git diff HEAD`; `packages/client/src/pages/editor/DraftPreview.tsx`; `packages/client/src/pages/editor/EditorLifecycleTabs.test.tsx`; `packages/client/src/pages/editor/EditorPreviewLifecycle.test.tsx`; `packages/client/src/pages/editor/ReleaseLifecycle.test.tsx`; `packages/server/src/low-code/questionnaire-lifecycle-config.spec.ts`; `packages/share/src/components/QuestionnaireLifecyclePages.tsx` | 认证与授权投影、越权与混淆代理、并发与幂等、数据解码与序列化、迁移与回滚、敏感数据与日志、范围与结构膨胀七个失败域均未发现问题；审查未修改仓库。数据库集成测试依赖本地开发环境，最终只读审查未重连数据库，机器证据见 T04/T05。|

本轮文档校验不是产品验收证据。T01 仅验证共享契约机器门；T02 自动化验证页签/开关、旧主题回落和缺封面布局，实际页面截图覆盖四种桌面布局及两种 390×844 窄屏布局。功能测试复用仓库现有框架，优先扩展主题、结果和低代码集成测试；写库证据须包含回滚或按本任务标识清理的结果。

改 share 后先 `pnpm --filter @lowcode/share build`，再验证依赖包；任务内按改动运行必要测试。单元结束一次运行受影响机器门：管理端 lint/build、后端 build/test、发布端 build，命令以 [dev-environment](../../context/dev-environment.md) 及内核为准。不要为验收自建临时服务、库或脚本。

## 回修

| 日期 | 反馈 | 改动 | 提交 |
| --- | --- | --- | --- |

## 决策与偏差

- `2026-11-10`：用户批准本轮两单元、master 串行执行、本地提交并推送及 B→A 最小规模接力例外；LC-009 verified 后保持 active，LC-010 在上游达标后新会话实施，线尾人工确认后统一收尾两单元。
- `2026-11-10`：以 `29fdbb5` 作为已批准编排与状态的提交检查点；提交后分支为 `master` 且工作区干净，LC-009 仅在当前会话继续。
- 本单元不新增数据库结构；生命周期配置沿用现有主题 JSON，结果规则继续保留在创建者可访问的草稿与发布快照。
- 如用户采用本轮自动衔接提示词，本单元 verified、授权范围内提交推送且工作区干净后创建后继会话；中间单元按 relay 规则保持 active，线尾人工确认后统一归档。工具未受理前不能写成“已创建”。

## 本轮串行编排

### 本轮范围与顺序

本节是本轮任务编排与会话衔接快照；产品验收标准只在各单元 spec 中定义。用户于 `2026-11-10` 的本会话实际消息批准两个单元及其计划，并明确授权 LC-009 当前会话实施、master 本地提交并推送、达标后自动创建 LC-010 本地项目会话。批准依据同时逐单元记在两份 spec 的「批准记录」；本文不是独立授权来源。

| 顺序 | 单元 | 验收 | 启动条件 |
| --- | --- | --- | --- |
| 1 | [LC-009 问卷欢迎页、填写页与结束页](./spec.md) / [计划](#任务表) | B Agent；非 AI 切片由独立只读 Agent 验收 | 已批准；当前会话实施 |
| 2 | [LC-010 AI 问卷草稿、页面文案与结果分类](../LC-010-ai-draft-enhancement/spec.md) / [计划](../LC-010-ai-draft-enhancement/plan.md) | A 人工；非 AI 流程仍由 Agent 验证 | LC-009 verified、独立最终审查完成、授权提交推送完成且工作区干净后创建新会话 |

直接在 `F:\react_project\lowcode` 的 `master` 单线实施。一单元一会话，同一时刻只有一个主会话写仓库；当前任务内允许只读的调查、验收与最终审查 Agent，不并行实施两个任务或单元。不要处理 LC-003 的遗留归档，不复用旧展示增强线的实施或提交授权。

两个单元采用 B → A，不满足 [relay](../../howto/relay.md) 的“至少三个单元或两个连续 B”条件。用户已在 `2026-11-10` 实际启动消息中明确批准本轮作为**一次最小规模例外**自动衔接；仅允许这一轮，不改通用接力规则、验收方式或 active 上限。

### 新会话启动提示词

下方模板为其他启动情形的说明，不是本轮授权凭据。本轮授权来自用户在当前会话实际发送的批准消息，并已记入两份 spec；不得把模板文字当作用户授权。

~~~text
批准并执行本轮两个工作单元的 spec.md、plan.md，以及 docs/work/LC-009-questionnaire-lifecycle/plan.md 的「本轮串行编排」 中的串行安排：
- LC-009-questionnaire-lifecycle
- LC-010-ai-draft-enhancement

当前会话只实施 LC-009。直接使用 F:\react_project\lowcode 的 master，不创建分支或 worktree，严格单线串行、一单元一会话。非 AI 功能由独立只读 Agent 按当前任务验收，主 Agent 负责集成和最终核对；禁止子 Agent 自行继续派生或实施后继单元。

本次明确批准 B→A 两单元作为 docs/howto/relay.md 最小规模条件的一次例外，仅用于本轮。其余接力规则不变，不改工作流阈值。LC-009 到 verified、最终审查完成、授权的提交推送完成且工作区干净后，才允许自动创建一个 LC-010 本地项目新会话。创建受理后旧会话停止仓库操作。LC-010 的真实 AI 效果等待我确认，不能自行标记 verified；确认后在 LC-010 会话收尾归档本轮两个单元。

授权本轮两单元在 master 本地提交并推送 origin/master；不包含发布或生产操作。允许使用已确认的非生产开发库读写本任务合成测试数据并清理；本规格不安排迁移，如发现必须改表，按协议先停止扩大范围。允许用已配置的 OpenAI 兼容接口发送本次合成演示需求及生成候选，产生正常调用费用；不得发送真实答卷、用户资料或凭据。

先按 AGENTS.md 启动链执行，核对工作区及上游依赖，按当前 plan 连续推进，不重做已批准讨论。把本轮实际授权依据记入两份 spec 的批准记录，不把历史接力探针当作新证据。本轮编排文档尚未提交：获批后先按本次提交授权，仅提交这五个编排文件及其中的批准/状态更新，建立干净实施起点，提交信息带 LC-009、LC-010；其他用户改动不得混入、撤销或擅自提交。提交钩子、本地配置键名与执行器按接力规则检查；只用 python scripts/validate_docs.py --env-keys 检查键名，不读取任何 .env* 内容。某探针无法确认时记录真实结果并转手动，不伪报环境已就绪。

创建 LC-010 前先 list_projects，按 F:\react_project\lowcode 匹配项目；create_thread 必须使用 target: { type: "project", projectId: 返回的项目ID, environment: { type: "local" } } 的嵌套结构，projectId/type 不能放顶层，不指定模型。下游提示词携带我在这条消息中实际授予的范围和权限，说明只执行 LC-010。工具不可用、项目不匹配或请求失败时，保留已完成结果，给出手动启动提示词；不能声称已经开了新会话。
~~~

如不采用自动衔接，在同一段提示词中把“本次明确批准 B→A……”那一段替换为：

~~~text
本轮由我手动开启下一会话。LC-009 验收、最终审查及授权的提交推送完成后按单元流程归档，并给出 LC-010 手动启动提示词；不要调用 create_thread。LC-010 只在我另开会话后实施，真实 AI 效果仍由我确认。
~~~

### 实施会话的环境与权限核对

- 本轮先核对两单元四个文件和 backlog 共五个文件的实际差异，再仅提交这五个文档文件及批准/状态更新，建立干净起点；如有其他用户改动，保留并报告，不能用重置或自动夹带提交来凑出干净工作区。
- 本轮不新增配置键。AI 使用现有 `OPENAI_BASE_URL`、`OPENAI_API_KEY`、`OPENAI_MODEL`；生命周期与评分使用现有 JSON/结果规则，无新增数据库迁移。
- 部署键检查已执行但因 `deploy/.env` 缺失未通过；它不是本地包开发配置检查，也不能证明服务连通性。LC-009 Preflight 仍须实查开发服务、端口和 UI 工具；真实 AI 只在 LC-010 使用合成内容验证。自动创建能力必须在 LC-009 交接前以真实 `list_projects` 和 `create_thread` 响应核实。
- 起停服务、环境和测试命令按 [dev-environment](../../context/dev-environment.md)；改 share 前读 [share-build](../../howto/share-build.md)。仅复用仓库测试设施，测试数据清理后当前任务才能 done。
- 每个切片在本任务取证；两单元最后均有一次独立[最终代码审查](../../howto/final-review.md)。方式 A 的真实 AI 质量等待用户确认，不设置集中验收单元，不以自动化名义跳过。
- 自动路径的中间单元按 relay 保持 active；手动路径各自按[归档流程](../../howto/archive.md)收尾。自动路径线尾确认后仅归档本轮两个单元。现有 LC-003 与本轮两个 draft 合计达到当前 active 上限，不再新建第三个单元或改大阈值。

### 自动衔接的工具参数

先 `list_projects`，使用实际返回且仓库路径匹配的项目 ID。工具可用性和真实受理结果是依据，本文不保证执行器一定成功。

~~~json
{
  "title": "LC-010 AI 问卷草稿、页面文案与结果分类",
  "prompt": "<按下方后继模板生成，并附用户实际发出的授权原文或可核对出处>",
  "target": {
    "type": "project",
    "projectId": "<list_projects 返回的匹配项目 ID>",
    "environment": {
      "type": "local"
    }
  }
}
~~~

`prompt` 和 `title` 位于顶层；`type`、`projectId`、`environment` 位于 `target` 内。不使用顶层 `type/projectId`、字符串 `target`、worktree 或推测的项目 ID。参数报错时核对实际工具 schema 和上述层级，不反复盲试。成功响应才报告创建；返回待建立的 clientThreadId 时按真实状态报告，不能拿它调用要求 threadId 的工具。无法创建就给用户下方手动模板。

后继会话提示词模板（由上游完成时填写真实证据，不将占位符原样发给下游）：

~~~text
执行 LC-010，自动接力（手动启动时改为“手动串行”）。仓库 F:\react_project\lowcode，master；只处理 docs/work/LC-010-ai-draft-enhancement/spec.md 和 plan.md 定义的单元，遵循 AGENTS.md 及 docs/work/LC-009-questionnaire-lifecycle/plan.md 的「本轮串行编排」。

上游 LC-009 已 verified，最终审查证据见其 plan，提交为 <实际提交号>，origin/master 推送结果为 <实际结果>，交接前工作区干净。先核对依赖路径与提交，再按本单元 plan 开始；不要重做上游或实施额外单元。

用户对本轮的实际批准与授权：<附用户实际发送的启动消息或可核对原话；必须包含两单元批准、master 串行、本地提交及推送、非生产测试数据读写清理和合成需求 AI 调用范围，不能仅引用本文件充当授权>。

当前授权不包含生产、部署、凭据轮换或读取 .env*。非 AI 行为交 Agent 验证，真实 AI 效果由用户确认；按方式 A 交接并等待确认后再 verified。<自动路径：线尾确认后按 relay/archive 归档本轮两个单元；手动路径：仅归档当前单元，上游已归档。> 不修改或归档其他活动单元。
~~~
