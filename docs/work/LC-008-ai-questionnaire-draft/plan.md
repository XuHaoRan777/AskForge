# AI 生成可编辑草稿 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：全部完成
- 阻塞：无
- 已交付：受保护的 AI 候选生成、预览与确认应用；AC-09 已由用户在真实兼容服务下完成人工验收。
- 下一步：完成 LC-004～LC-008 接力线归档，恢复 active 上限并通过 archive-gate。

Preflight：核对当前内容验证、JWT/owned/mutable 边界及 `deploy/.env.example` 与 server 现有环境加载方式。仅用 env-keys 查键，真实提供商可达性不由配置文件推测；确认题型配置契约。验收问卷和后端请求只含本任务模拟需求，不读取历史答卷；测试数据在任务 done 前清理。

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | 接入统一配置和受保护的结构化生成接口 | `done` | AC-01、02、05、06、07、08 的机器证据：请求/结构验证、仅指定数据出站、配置关闭、鉴权/归属/已有答卷拒绝且上游零调用、30 秒超时与上游/非法内容故障；使用仓库测试设施 |
| T02 | 在编辑器预览候选并确认应用为可编辑内容 | `done` | AC-03、04 的可机器验证部分：候选与已编辑内容隔离、取消/失败保值、旧响应隔离、保留主题/模式并清空旧结果规则；实际体验归本单元人工验收 |
| T03 | 准备真实 AI 演示 | `done` | AC-09 的本单元人工交接；清理演示数据，不写生产 |
| T04 | 最终代码审查 | `done` | 受影响模块机器门各一次、当前事实同步；未参与实现的上下文按 docs/howto/final-review.md 审完整 diff、所有失败路径测试和数据出站边界 |

## 验证与收尾

share 修改后先构建，再跑依赖包机器门；工作流配置改变时运行相应文档/env 校验与仓库工作流测试。上游故障只在仓库既有测试设施内模拟，不搭临时模型服务。

T04 通过后按方式 A 记录交接，将人工证据记为 blocked 并登记 Backlog。用户确认后记录 AC-09 passed，Promote 本单元事实并与 LC-004～LC-008 一并归档；恢复 active 上限默认值，不处理既有 LC-003。

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| Preflight | passed | `python scripts/validate_docs.py`; `python scripts/validate_docs.py --env-keys`; `git status --short`; LC-007 提交和依赖路径核对 | `docs/work/LC-008-ai-questionnaire-draft/spec.md` | 文档校验 0 问题；env-keys 报 `deploy/.env` 缺失（仅部署插值文件，不阻塞本地包启动）；工作树干净，当前 `master` 与 `origin/master` 同为 `b8ad303`；LC-007 已交付并归档，规格列出的三个依赖路径均存在。AI 本地配置只确认用户准备且配置文件路径存在，未读取任何 `.env*` 内容或发送真实请求。复核现有 owned/mutable/content 校验、共享题型契约和 Compose `env_file` 运行时注入。 |
| T01 AC-01/02/05/07/08 | passed | `pnpm --filter @lowcode/share build`; `pnpm --filter @lowcode/server build`; `pnpm --filter @lowcode/server exec tsc --noEmit`; `pnpm --filter @lowcode/server test --runInBand --runTestsByPath src/low-code/questionnaire-ai-draft.spec.ts` | `packages/server/src/low-code/questionnaire-ai-draft.ts`; `packages/server/src/low-code/questionnaire-ai-draft.spec.ts`; `deploy/.env.example` | share 先构建通过，服务端构建与类型检查通过，最新定向测试 21/21 通过：严格请求键、题数边界、仅需求和题数出站、三个键分别缺失时关闭、六类组件/选项/数量校验、ID 规范化、超时、上游状态和非法内容。生成返回前复用保存草稿的 content 校验。首轮发现 Jest 类型与假时钟断言问题，修复测试后重跑通过。真实 AI 未调用。 |
| T01 配置合同 | passed | `python scripts/validate_docs.py`; `python -m unittest discover -s scripts/tests -t .` | `deploy/.env.example`; `scripts/workflow.conf` | 首次检查发现模板属性格式不符且消费文件未列入 env-group；补齐三项属性并登记服务端消费文件后文档校验通过，工作流脚本 77/77 通过。 |
| T01 AC-06 | passed | server 目录 `pnpm exec node --env-file=.env.development --experimental-vm-modules node_modules/jest/bin/jest.js questionnaire-ai-draft.integration.spec.ts --runInBand`; 同入口执行 `low-code.controller.spec.ts --runInBand` | `packages/server/src/low-code/questionnaire-ai-draft.integration.spec.ts`; `packages/server/src/low-code/low-code.controller.spec.ts` | 集成 3/3、路由 15/15：匿名/失效/过期 JWT 拒绝；无效/不存在/他人问卷和已有答卷零上游调用；合法生成不改 Page、不建 Component。测试 afterAll 删除本任务问卷并断言关联组件与答卷为零，连接关闭。 |
| T01 启动验证 | passed | `pnpm dev server`（进程级关闭 AI 配置） | `packages/server/src/low-code/low-code.service.ts` | 首次 Nest 启动失败：可选构造参数未显式标注，反射元数据为 Object。补显式类型后构建、启动和受保护路由测试通过；两次本任务启动进程均已通过 Ctrl+C 停止。未请求真实 AI。 |
| T02 AC-03/04 | passed | `pnpm --filter @lowcode/client test --run AiDraftButton.test.tsx --runInBand`; `pnpm --filter @lowcode/client exec vitest run src/pages/editor/AiDraftButton.test.tsx`; `pnpm --filter @lowcode/client exec tsc --noEmit` | `packages/client/src/pages/editor/AiDraftButton.tsx`; `packages/client/src/pages/editor/AiDraftButton.test.tsx`; `packages/client/src/store/editorSession.ts` | 首次命令误将 Jest 的 `--runInBand` 用于 Vitest，Vitest 在测试启动前拒绝该参数；改用 Vitest 入口重跑通过，5/5。类型检查通过。覆盖候选不写入、取消/失败保值、应用后保留主题/模式并清空结果规则、问卷/账号切换与卸载后的迟到响应隔离。 |
| T03 AC-09 | passed | 用户在真实兼容服务下手动操作 | `docs/work/LC-008-ai-questionnaire-draft/plan.md` | 用户确认：“ai生成问卷方面没问题了”；按人工验收完成，真实请求与生成质量由用户验证。 |
| T04 最终代码审查 | passed | `pnpm --filter @lowcode/share build`; `pnpm --filter @lowcode/client lint`; `pnpm --filter @lowcode/client build`; `pnpm --filter @lowcode/server build`; `pnpm --filter @lowcode/server test`; `python -m unittest discover -s scripts/tests -t .`; `python scripts/validate_docs.py`; 独立 reviewer 按 `docs/howto/final-review.md` 审查完整差异 | `docs/specs/questionnaire-design.md`; `docs/specs/frontend.md`; `docs/specs/backend.md`; `packages/client/src/pages/editor/AiDraftButton.tsx`; `packages/server/src/low-code/questionnaire-ai-draft.ts` | 共享包构建、client lint/build、server build、server 全量测试（8 套通过，46 项通过，3 套/34 项跳过）、工作流测试 77/77 均通过；独立 Subagent 审查结论：七个失败域无 finding，认证/权限/外部回调失败路径有仓库测试证据；LC-008 回修 `b22da86` 定向测试与类型检查通过；AC-09 由用户确认通过。 |

## 交接

- 和讨论时不一样的：机器门、失败路径测试、独立代码审查及真实兼容服务人工验收均已通过。
- 需要你测的：无；用户已确认 AI 生成问卷流程没有问题。

## 回修

| 日期 | 反馈 | 改动 | 提交 |
| --- | --- | --- | --- |
| 2026-11-10 | “第一次使用报了 502，是等待时间有问题么？” | 在现有 30 秒总超时内，对上游 502/503/504 或网络失败最多重试一次；补充 502 后成功的机器测试。 | `b22da86`；用户确认 AI 生成流程正常；定向后端测试与类型检查通过；同步 `docs/specs/backend.md`「启动与全局行为」。 |
| 2026-11-10 | “我写的提示词会显示在答卷编辑效果区域的顶部，这是为什么？我不需要在这显示。” | AI 候选预览不再渲染模型 `desc`；确认应用时保留当前页面详情，避免把生成需求/模型描述写入答卷效果区；补充 UI 断言。 | `b22da86`；用户确认 AI 生成流程正常；定向前端测试与类型检查通过；同步 `docs/specs/questionnaire-design.md`「编辑与草稿」与 `docs/specs/frontend.md`「状态与组件体系」。 |

## 决策与偏差

- 用户确认 OpenAI 兼容接口；采用服务端适配，模型不能读取历史答卷。
- 真实 AI 效果在本单元人工确认，不转嫁给其他单元，不设集中验收单元。
