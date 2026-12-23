# AI 草稿合并调用

> ID：`LC-013`
>
> 状态：`approved`

## 目标

把 AI 草稿的题目生成和结果规则生成合成一次调用，缩短用户等待；AI 直接产出新规则结构，清理 LC-012 遗留的区间换算兼容层。

## 非目标

- 不做流式返回。
- 不改题目生成的内容风格与质量。
- 不改模型配置、超时时间或重试次数。
- 不改前端"候选可编辑和试算""仅应用问卷"的既有行为。
- 不改公开发布端行为；AI 相关逻辑继续限于创建者编辑态。

## 验收标准

- AC-01（`用户要求`）：AI 草稿接口合并为一次调用。请求字段沿用现有 `QuestionnaireAiDraftRequest`（含 `generateResults`、`resultCount` 等）；响应合并为 `{ page_name, desc, tdk, components, pageCopy?, resultConfig? }`，`resultConfig` 遵循 LC-012 的 `{ enabled, optionScores, rules, fallback }` 新结构。`generateResults` 为 false 或 `resultConfig` 响应校验失败时，响应不含 `resultConfig`。
- AC-02（`用户要求`）：提示词合并后要求模型一次性输出题目和（可选）结果规则。规则字段、取值范围、数量上限、默认结果结构与 LC-012 的新规则一致；选项条件引用的 `componentId` / `optionId` 必须匹配同次生成的组件与选项，分数条件 `lineId` 固定为 `'all'`（AI 不产出分支）。超过本单元数量上限（含默认结果最多 10 条）或引用不存在的组件/选项的规则按校验失败处理。
- AC-03（`用户要求`）：响应校验按题目和规则两段分别做。题目校验通过、规则校验失败时，接口仍返回题目部分，`resultConfig` 省略；两段都失败时按现有错误通道返回。校验失败记录固定原因码，不记录提示词或生成正文。
- AC-04（`建议采纳`）：删除独立的 AI 结果接口及其客户端调用和前端"重试结果"按钮；`questionnaire-ai-results.service.spec.ts`、`questionnaire-ai-results.integration.spec.ts`、`questionnaire-ai-results.spec.ts` 删除，合并测试放到现有草稿测试里。控制器移除结果阶段路由。
- AC-05（`建议采纳`）：AI 相关路径不再调用 `migrateRangesToRules` 做"区间 → 规则"换算；该迁移函数本身保留给历史数据使用，不删除。
- AC-06（`用户要求`）：前端"仅应用问卷"按钮保留，行为不变；"应用问卷与结果"按钮在响应含 `resultConfig` 时启用，没有时隐藏。候选编辑和试算沿用既有交互；只保留单阶段进度条。
- AC-07（`建议采纳`）：合并后的总超时保持 60 秒、最多重试 2 次；请求日志记录单次请求的耗时、状态、`inputChars`、`outputChars` 以便后续评估合并效果。
- AC-08（`建议采纳`）：保存、发布与 AI 接口继续校验 JWT 和问卷归属；跨账号或过期 JWT 被拒绝；AI 接口仍受"无答卷编辑保护"限制。

## 验收方式

`A 人工验收`。Agent 跑机器门、AI 接口合并后的单元/集成测试（含规则校验失败的容错路径、`resultCount` 边界、JWT 与无答卷保护失败路径）、最终代码审查；实际生成速度和候选质量由用户在真实页面确认。

## 结构与契约

- 共享类型 `QuestionnaireAiDraft` 新增可选 `resultConfig?: QuestionnaireResultConfig`；删除独立的 `QuestionnaireAiResultsRequest` / `QuestionnaireAiResultsResponse` 及其校验函数（AC-01、AC-02、AC-04）。
- 后端：`questionnaire-ai-draft.ts` 的 `normalizeQuestionnaireAiDraft` 与 `buildSystemPrompt` 扩展以覆盖规则段；删除 `questionnaire-ai-results.ts` 与其三个测试；控制器移除结果接口路由（AC-01～AC-05、AC-07、AC-08）。
- 管理端：AI 草稿按钮组件去掉结果阶段状态、重试按钮与两段进度，改为单阶段进度（AC-06）。
- 不新增数据库表、列或迁移；`page.result_config` 结构保持 LC-012 的新规则结构。

## 涉及的当前事实

- [`questionnaire-design.md`「编辑与草稿」](../../specs/questionnaire-design.md#编辑与草稿)：AI 草稿单阶段生成与应用流程。
- [`questionnaire-design.md`「数据契约（归档时再生成）」](../../specs/questionnaire-design.md#数据契约归档时再生成)：合并后的 AI 草稿请求与响应形状。
- [`frontend.md`「状态与组件体系」](../../specs/frontend.md#状态与组件体系)：AI 草稿按钮与候选面板。
- [`backend.md`「数据契约（归档时再生成）」](../../specs/backend.md#数据契约归档时再生成)：AI 控制器路由与两阶段合并说明。

## 依赖

- LC-012：`QuestionnaireResultConfig` 新规则结构、`questionnaireResultError` 校验函数、`migrateRangesToRules`（保留但不再用在 AI 路径）

## 批准记录

- 批准依据：`2026-11-17` 用户在本会话说"建议采纳的都加上，落盘"，批准本规格全部 AC 与计划任务表。
- 批准时间：`2026-11-17`
- 特殊授权：用户授权提交本次 LC-013 文档；实施阶段的代码提交、推送与发布仍须另行授权。
