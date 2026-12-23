# AI 问卷草稿、页面文案与结果分类 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：无
- 阻塞：无
- 下一步：已归档。

Preflight（`2026-11-11`）：`python scripts/validate_docs.py` 通过；启动时 `git status --short` 为空，`master` 与 `origin/master` 同为 `8967b9d2659432443be20224391b8e67cd4f3aa2`，LC-009 带单元号提交存在。四条依赖路径均存在。`python scripts/validate_docs.py --env-keys` 未通过：`deploy/.env` 不存在（未读取任何环境文件）；按接力约定将配置可用性留作用户手动确认，实施期只验证缺配置处理，实际 AI 演示前再确认可用。Node `v24.19.0`、pnpm `12.11.2`；本地 MySQL/Redis 容器 `local-mysql97`、`local-redis8` 在运行，`3006` 已被进程占用，验证时保留该进程并另选端口。本单元不安排迁移；真实 AI 请求只发送本次合成演示需求和候选内容。

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | 定义最小生成选项、页面候选与第二阶段结果请求/响应共享契约 | `done` | 无，机器门；所有新增字段指向本规格 AC，复用现有生命周期和评分类型 |
| T02 | 第一阶段支持排版增强与欢迎/结束文案候选 | `done` | AC-01～AC-03；仓库内模型响应测试和管理端候选测试，确认输入题计数及主题合并 |
| T03 | 第二阶段串行生成总分规则并验证数量、引用与各类可达 | `done` | AC-04～AC-06；现有后端/评分测试覆盖离散总分、多选、默认及非法规则，候选不落库 |
| T04 | 完成两阶段进度、失败保留、只重试结果、预览/应用与会话隔离 | `done` | AC-07～AC-09；扩展 AiDraftButton 等既有测试并由独立 Agent 验证非 AI 行为 |
| T05 | 完成两阶段授权/错误路径、保存复制发布和真实效果交接 | `done` | AC-10、AC-11 用仓库测试取证；AC-08 涉及的持久化回归在本任务补齐同一证据行；AC-12 留用户真实效果验收，不伪报 passed |
| T06 | 最终代码审查 | `done` | 先跑受影响包的单元结束机器门，再派未写代码的只读上下文按 final-review 审查完整差异；修复只复核 finding |

单线顺序实施，每阶段外呼也严格串行。独立 Agent 验收当前任务的非 AI 行为，不修改 spec/plan/Backlog，不提前实施后继任务；不把真实 AI 内容质量交给模拟测试替代。

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| T01 | `passed` | `pnpm --filter @lowcode/share build` | `packages/share/dist/index.d.ts` | 构建通过；检查声明已导出新增请求、响应和文案类型，旧请求仍仅需原必需字段 |
| T02 | `passed` | `pnpm --filter @lowcode/server test --runInBand src/low-code/questionnaire-ai-draft.spec.ts`; `pnpm --filter @lowcode/client test --run AiDraftButton.test.tsx`; `pnpm --filter @lowcode/server build`; `pnpm --filter @lowcode/client lint`; `pnpm --filter @lowcode/client build` | `packages/server/src/low-code/questionnaire-ai-draft.spec.ts`; `packages/client/src/pages/editor/AiDraftButton.test.tsx` | 28+7 项通过；首轮 TS 联合类型和客户端默认 theme 类型报错已修复并通过对应复测；build 仅有现存 chunk size 警告。AC-01～03 |
| T03 | `passed` | `pnpm --filter @lowcode/server test --runInBand src/low-code/questionnaire-ai-results.spec.ts src/low-code/questionnaire-ai-results.service.spec.ts src/low-code/questionnaire-ai-draft.spec.ts src/low-code/low-code.controller.spec.ts`; `pnpm --filter @lowcode/server build`; `pnpm --filter @lowcode/client test --run AiDraftButton.test.tsx`; `pnpm --filter @lowcode/client lint`; `pnpm --filter @lowcode/client build` | `packages/server/src/low-code/questionnaire-ai-results.ts`; `packages/server/src/low-code/questionnaire-ai-results.spec.ts`; `packages/client/src/pages/editor/AiDraftButton.test.tsx` | 新旧结果/草稿测试共 52 项通过；15 项需 `SERVER_PORT`/`JWT_SECRET` 的现有 HTTP 认证用例跳过，guard 元数据和服务层归属/答卷保护测试通过；构建只有现存 chunk size 警告。AC-04～06，AC-10 服务层部分 |
| T04 | `passed` | `pnpm --filter @lowcode/client exec tsc --noEmit`; `pnpm --filter @lowcode/client test --run AiDraftButton.test.tsx` | `packages/client/src/pages/editor/AiDraftButton.tsx`; `packages/client/src/pages/editor/AiDraftButton.test.tsx` | 13 项通过；覆盖两阶段失败保留、只重试/取消结果阶段、无效规则不误报成功、仅应用问卷、规则编辑与完整答案试算，以及切换账号或编辑会话后的迟到响应隔离。独立只读复核确认取消保留候选、拒绝无效规则误报成功两项 finding 已关闭，无剩余风险。AC-07～09 |
| T05 | `passed` | `pnpm --filter @lowcode/server test --runInBand`; `pnpm --filter @lowcode/server test --runInBand src/low-code/questionnaire-ai-draft.spec.ts src/low-code/questionnaire-ai-results.spec.ts src/low-code/questionnaire-ai-results.service.spec.ts src/low-code/questionnaire-ai-results.integration.spec.ts src/low-code/low-code.controller.spec.ts`; `SERVER_PORT=3005 pnpm --filter @lowcode/server test --runInBand src/low-code/low-code.controller.spec.ts`; `pnpm --filter @lowcode/server exec node --env-file-if-exists=.env.development --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand src/low-code/low-code.controller.spec.ts`; `pnpm --filter @lowcode/server exec node --env-file-if-exists=.env.development --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand src/low-code/questionnaire-ai-results.integration.spec.ts -t LC-010`; `pnpm --filter @lowcode/server exec node --env-file-if-exists=.env.development --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand src/low-code/questionnaire-ai-draft.integration.spec.ts`; `pnpm --filter @lowcode/server test --runInBand src/low-code/questionnaire-ai-draft.spec.ts src/low-code/questionnaire-ai-results.spec.ts`; `pnpm --filter @lowcode/server build`; `pnpm --filter @lowcode/client exec tsc --noEmit`; `pnpm --filter @lowcode/client test --run AiDraftButton.test.tsx`; `pnpm --filter @lowcode/client lint`; `pnpm --filter @lowcode/client build`; `pnpm --filter @lowcode/share build`; `python scripts/validate_docs.py` | `packages/server/src/low-code/questionnaire-ai-results.integration.spec.ts`; `packages/server/src/low-code/low-code.controller.spec.ts`; `packages/client/src/pages/editor/AiDraftButton.test.tsx` | 全量 server 12 套件 89 项通过，41 项因未注入 DB/JWT 环境而跳过；AI 请求/结果边界测试 53 项通过，client 候选测试 14 项通过；两份既有 MySQL 集成测试分别 3 项通过；复用运行中的后端 `3005` 验证匿名/无效 JWT 与签名过期 JWT 路由共 19 项全部通过；结果阶段配置缺失、HTTP 错误、一次重试、两次网络失败、安全错误和 30 秒超时已覆盖；应用候选样式 ID 的保存/复制/发布映射及公开数据隔离测试通过；AC-01 结果总数 2～10 的服务端边界拒绝及客户端 ARIA 范围均已验证；share/server/client 机器门通过，client build 仅有既存 chunk-size 警告。AC-01、AC-08、AC-10～11；AC-12 待用户真实 AI 效果验收 |
| AC-12 | `passed` | 用户人工验收 | 用户会话 `2026-11-12` | 用户确认：“ai生成是可以了，也符合工作单元主要目的，样式就优化到这，收一下，归档提交推送。”具体视觉细节未逐项单独复验。 |
| T06 | `passed` | `git diff 8967b9d2659432443be20224391b8e67cd4f3aa2`; 两名独立只读 Agent 按 `docs/howto/final-review.md` 审查完整差异及未跟踪文件；对两项 finding 的针对性复核 | `docs/howto/final-review.md`; `packages/server/src/low-code/low-code.controller.spec.ts`; `packages/server/src/low-code/questionnaire-ai-results.ts`; `packages/client/src/pages/editor/AiDraftButton.tsx` | 独立 Spec 与 Standards 审查覆盖七个失败域；初始两项 finding（过期 JWT HTTP 证据、结果数量无上限）均已关闭并复核。过期 token 对两个 AI 路由的 HTTP 用例 19 项通过；数量现按用户确认写入 AC-01 为 2～10，并由服务端边界及客户端控件测试覆盖。审查未发现其他 AC、权限、投影、并发、迁移、安全或范围问题；未新增迁移。 |

本轮仅编排，空表不表示任何 AC 通过。复用 `questionnaire-ai-draft.spec.ts`、现有 AI/低代码集成测试、评分测试及 `AiDraftButton.test.tsx` 所在框架；新用例必须直接对应本规格 AC，不建临时服务、库或验收脚本。每条 AC 至多一行；后续回归更新原行，不堆叠重复证据。

改 share 后先 `pnpm --filter @lowcode/share build` 再验证依赖包；任务内跑必要测试，修复循环遵守验证预算。单元结束按 [dev-environment](../../context/dev-environment.md) 与内核运行受影响包的构建、类型/静态检查和测试，再进入最终代码审查。写库测试完成前清理本任务数据；真实模型返回正文不直接作为敏感日志入库。

## 交接

- 和讨论时不一样的：你于 `2026-11-11` 明确将结果分类总数定为 2～10 类，已写入 AC-01 并由两阶段服务端和管理端共同限制。
- 需要你测的：在无答卷的测试问卷上使用真实 AI 兼容服务，按“新员工入职体验、流程指引、培训支持与改进建议”生成 4 道输入题，开启排版增强、欢迎页、结束页和 3 类结果；确认题目应用后仍可编辑，展示排版及两页文案可用，分档说明符合需求。若问卷已有答卷，先复制后测试；无需保存或发布来确认效果。AC-12 通过后回复“没问题”。

## 回修

| 日期 | 反馈 | 改动 | 提交 |
| --- | --- | --- | --- |
| `2026-11-12` | “React has detected a change in the order of Hooks called by null…useStoreComponents.ts:14，修复这个问题。” | 定位为右侧 ComponentFields 在未选中组件时提前返回，选中后才调用 useStoreComponents，导致 App.useApp 的 useContext 条件执行；将 Hook 移到提前返回之前，保持每次渲染顺序固定。新增对应回归测试覆盖未选中→选中并编辑属性→取消选中→再次选中，确认无 Hook 顺序错误且修改保留。首次类型检查发现测试直接访问联合类型 title 不合法，改用对象匹配断言后，client 类型检查与 ComponentFields 测试 1 项通过；浏览器控制台效果待用户刷新复测。 | 见归档提交 |
| `2026-11-12` | “AI 生成设置里面结果分类不需要设置数量和额外要求了是吧？问卷预览、欢迎页、结束页、结果分类都不能往下滚动；欢迎页和结果页宽度需要和问卷一样。” | 定位为 AI 弹窗沿用旧版 Tabs 选择器，与当前 Ant Design 6 的 body-holder/body/content 结构不匹配，导致内容被裁剪。按当前组件结构贯通两层 Tab 的 Flex 限高和内部滚动，导航与底部操作仍固定；三种页面预览共用 380px 最大宽度及边框，窄屏随可用宽度收缩。保留结果数量与额外需求输入，补充勾选后可配置、数量含默认结果与额外需求可留空的说明。client 类型检查通过，AiDraftButton 测试 15 项通过（测试环境有 CSS 解析提示）；真实长内容滚动及同宽效果待用户复测。 | 见归档提交 |
| `2026-11-12` | “滚动是带着上面3个tab行一起滚动的，需要限制内问卷内部。” | 编辑画布外层改为限高纵向 Flex，欢迎页/填写页/结束页 Tab 保持在滚动区外，仅其下问卷内容独立滚动；内容区允许收缩、阻止纵向滚动串联，并预留滚动条空间避免宽度变化。沿用内容区类名，保持组件工具栏的可见性观察及滚动定位跟随实际问卷区域。client 类型检查通过，EditorLifecycleTabs 对应测试 3 项通过（测试环境有 CSS 解析提示）；长问卷滚动与 Tab 固定效果待用户复测。 | 见归档提交 |
| `2026-11-12` | “全部生成结果非常长，需要 Tab 分阶段展示、动效与状态反馈，按钮始终显示；点击编辑页顶部按钮时整栏抖动、右侧出现滚轮。” | 候选弹窗限定在视口内，固定状态区、Tab 导航和底部操作区，仅当前内容区滚动；主 Tab 为生成设置/问卷预览/结果分类，页面预览与结果区间/选项分值/答案试算各自分栏切换；分值和区间桌面双列、窄屏单列。六个操作按钮固定渲染与文案，按阶段禁用/加载，结果完成不抢当前 Tab；切换保留表单、候选编辑与试算答案，支持减弱动效偏好。编辑器使用视口高度与面板独立滚动，顶部横向滚动容器显式关闭纵向溢出并为按钮按下位移预留空间，保存/发布加载时固定宽度，长标题截断保留完整提示。client 类型检查、Lint、构建通过，候选交互测试 15 项通过；构建仅现存 chunk-size 警告，测试环境有 CSS 解析提示但套件通过。实际长内容布局、窄屏与顶部栏点击效果待用户复测。 | 见归档提交 |
| `2026-11-12` | “生成问卷的时候有时返回‘AI 返回的草稿格式无效，请调整需求后重试’，这是提示词要求不严格么？” | 对齐第一阶段提示词与既有校验：补齐字段类型/精确对象示例、问卷名长度、选项最少两项且去空白后唯一、非空文案、实际输入题数及按勾选项生成的页面文案结构。保持校验和拒绝行为不变；失败日志增加固定原因码与字段路径，传输日志增加白名单 finish_reason，便于区分字段/题数问题与上游报告的长度截断，不记录模型正文或未知字段名/值。本次未取得用户失败响应，不能断言实际根因或成功率已改善。server 类型检查通过，AI draft/results 两套件 67 项通过，新增诊断原因/路径、日志隐私及截断标记测试。 | 见归档提交 |
| `2026-11-12` | “按你的建议先优化一下”（结果生成持续超时） | 结果阶段模型输入与输出使用请求内短编号，校验题目/选项归属、重复及类别可达后还原编辑器 ID，减少 UUID 的输入输出开销；两阶段增加关联请求 ID、HTTP 状态、重试、响应头等待、正文接收与 JSON 解析的耗时/长度日志，不记录提示词、正文、地址或凭据。保留既有评分与区间生成语义及 60 秒总预算；本轮尚未将区间计算转移给代码，真实延迟根因与提速幅度待用户复测日志确认。server `tsc --noEmit --incremental false` 通过；AI draft/results 两套件 59 项通过，覆盖短编号往返/冲突/非法引用、分段计时、日志脱敏及响应头/正文超时。 | 见归档提交 |
| `2026-11-12` | “ai生成的等待时间翻倍，现在太短了，测了两次生成都是超时” | 按用户本次反馈调整 AC-11：问卷生成及结果分类每阶段后端总超时由 30 秒延长到 60 秒，前端由 35 秒延长到 70 秒；重试次数不变。client/server `tsc --noEmit` 通过（server 加 `--incremental false`）；`pnpm --filter @lowcode/server test --runInBand src/low-code/questionnaire-ai-draft.spec.ts src/low-code/questionnaire-ai-results.spec.ts` 53 项通过，两阶段均验证 30 秒和 59.999 秒不取消、60 秒取消。真实生成效果仍待用户复测。 | 见归档提交 |
| `2026-11-12` | 当前会话：“现在新建问卷的时候什么都不做返回列表仍然会自动新建，这个体验不好，需要调整，什么都不做不可以自动保存为新的。” | 新建后未编辑即返回列表时删除刚创建的空问卷；已有问卷的返回行为不变。 | 见归档提交 |

## 决策与偏差

- `2026-11-10`：本单元是同一个完整 AI 草稿交付目标，问卷生成与结果规则生成是内部两个串行请求，不拆成并行开发单元。
- 不新增环境变量，沿用既有三个 OpenAI 兼容配置键；本轮不读取或检测实际值，不承诺当前外部服务可用。
- `2026-11-11`：最终审查发现结果分类数量无上限后，用户明确将 AC-01 范围批准为 2～10 类；服务端两阶段与管理端输入统一执行该范围。
- 结果分类只面向创建者；统计沿用已发布规则实时重算，无新增成绩持久化。
- 方式 A 线尾已获用户确认，按接力规则归档本轮两单元。
