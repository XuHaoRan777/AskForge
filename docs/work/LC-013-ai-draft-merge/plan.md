# AI 草稿合并调用 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：无（T01～T04 已完成）
- 阻塞：无
- 下一步：无

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | 共享类型调整：QuestionnaireAiDraft 增加可选 resultConfig，删除独立结果请求/响应类型及校验 | `done` | AC-01、AC-02（类型部分）、AC-04（类型删除）；共享单测 |
| T02 | 后端合并提示词、合并响应校验、删除结果接口与相关测试、补容错路径测试 | `done` | AC-01、AC-02、AC-03、AC-04、AC-05、AC-07、AC-08；服务端测试与集成测试 |
| T03 | 前端合并应用流程，去掉结果重试与两段进度，`resultConfig` 控制应用按钮启用 | `done` | AC-06；AI 草稿按钮交互测试 |
| T04 | 最终代码审查 | `done` | 全量机器门、独立审查 |

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| T01 | `passed` | `python scripts/gate.py share-build` | `packages/share/dist/index.d.ts` | share 构建通过；仓库无 share 专属测试文件，以构建验证类型导出。 |
| T02 | `passed` | `python scripts/gate.py server-build server-test`；`pnpm --filter @lowcode/server test --runInBand low-code.controller.spec.ts`；`pnpm --filter @lowcode/server test --runInBand questionnaire-ai-draft.spec.ts` | `.git/workflow/server-build.log`、`.git/workflow/server-test.log`、`packages/server/src/low-code/questionnaire-ai-draft.spec.ts` | 草稿 60 项与服务保护、JWT 策略拒绝测试通过；补回合并请求收到响应头后读取响应体超时且不重试的 AC-07 用例，并验证超时日志脱敏。无效/跨账号与有答卷保护、匿名/无效/过期 JWT 有不依赖外部环境的证据；真实 MySQL/HTTP 47 项因未加载环境跳过，不计作通过，最终后端统计见 T04。未写库，无测试数据。首轮 Object.hasOwn/Array.at 编译兼容问题及测试 passport 类型缺失已修复。 |
| T03 | `passed` | `pnpm --filter @lowcode/client test src/pages/editor/AiDraftButton.test.tsx`；`python scripts/gate.py client-lint client-build` | `packages/client/src/pages/editor/AiDraftButton.test.tsx`、`.git/workflow/client-build.log` | 最终 13 项交互测试全过，lint 与构建通过；覆盖单次请求、规则缺失降级、规则编辑校验、分数/选项/混合条件试算、仅应用问卷、取消与会话切换。首两轮的复杂交互分别超过默认 5 秒，未报行为断言错误；仅为规则编辑及条件试算用例设置 15 秒预算后全过。 |
| T04 | `passed` | `python scripts/gate.py` | `.git/workflow/server-test.log`、`.git/workflow/release-build.log` | LC-013 代码提交后重跑全量门，8/8 通过；后端 119 passed、47 skipped，前端与发布端构建通过。HEAD 为 `3f677d5`，代码指纹 `3a9a42487ae61302`。47 项真实 MySQL/HTTP 测试未运行，不计作通过。 |
| 人工验收 | `passed` | 用户确认：“测试ai生成可以” | `docs/work/LC-013-ai-draft-merge/plan.md` | 方式 A 人工验收通过，按用户原话登记；用户授权归档、提交与推送。 |
| T04 | `passed` | 独立最终代码审查；AC-07 响应体超时覆盖定向复核 | `docs/howto/final-review.md`、`packages/server/src/low-code/questionnaire-ai-draft.spec.ts` | 独立 Subagent 按完整差异完成七个失败域审查，无 actionable finding，AC-08 失败路径有仓库测试证据。删除旧结果测试造成的响应体超时覆盖缺口已补齐，60/60 草稿测试通过，原审查者只复核该项并确认关闭。真实 MySQL/HTTP 47 项跳过未计通过；真实生成通过用户方式 A 确认。 |

## 交接

- 和讨论时不一样的：无新增能力；原“结果额外需求”统一写入“问卷需求”，生成设置提示已更新。真实 MySQL/HTTP 测试因未加载环境跳过，未计作通过。
- 需要你测的：用户已于 `2026-11-17` 确认“测试ai生成可以”，方式 A 人工验收通过。

## 回修

| 日期 | 反馈 | 改动 | 提交 |
| --- | --- | --- | --- |

## 决策与偏差

- `2026-11-17`：用户确认慢的痛点来自两段调用的串行，模型为 qwen flash 系列，不是提示词问题；本单元只做合并，不做流式，不做提示词内容风格的改动。
- `2026-11-17`：AI 响应校验按题目和规则两段分别做，规则校验失败时仅返回题目部分（容错），两段都失败走现有错误通道。
- `2026-11-17`：清理 LC-012 遗留的区间换算在 AI 响应路径上的使用；`migrateRangesToRules` 保留给历史数据。
- `2026-11-17`：前端"仅应用问卷"按钮保留；"应用问卷与结果"根据响应中是否带 `resultConfig` 启用。
