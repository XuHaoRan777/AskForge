# 问卷结果分类规则

> ID：`LC-012`
>
> 状态：`approved`

## 目标

把结果卡从"分数区间"改为"规则列表"：一条规则由选项条件和分数条件组成，按顺序匹配，命中第一条就归入对应结果。
现有问卷的分数区间经前向迁移换算成等价规则，答题人仍不看结果卡，结果只在创建者统计页"结果统计"Tab 使用。

## 非目标

- 不改结果卡的可见范围，答题人仍看不到。
- 不加维度分数、多总分、规则之间的"或"关系、图形化规则编辑器。
- 不改 AI 草稿接口；AI 继续产出旧结构，由迁移函数换算成规则。
- 不对带不同选项条件的规则做"永远不会被命中"的检查。

## 验收标准

- AC-01（`用户要求`）：共享类型 `QuestionnaireResultConfig` 替换为 `{ enabled, optionScores, rules, fallback }`。`optionScores` 维持现有选项分值表。`rules` 为按顺序排列的数组，每条规则是 `{ title, description?, conditions: Condition[] }`；`Condition` 为 `{ kind: 'option', componentId, optionId }` 或 `{ kind: 'score', lineId: string | 'all', min, max }`，`min`、`max` 为非负整数且 `min <= max`。`fallback` 为 `{ title, description? }`，不属于 `rules`。字段严格校验，非法字段、空标题、非整数分数、条件引用不存在的题/选项/线均拒绝。规则数量上限 20 条（不含 `fallback`）。
- AC-02（`用户要求`）：答题人按 `rules` 顺序匹配，一条规则内所有条件都满足才算命中；命中第一条对应结果，都未命中归入 `fallback`。选项条件引用的题可以是任何线上的题，没走过那道题视为不满足；分数条件 `lineId` 为某条线时按该线实得分计算，没走过那条线视为不满足；`lineId` 为 `'all'` 时按全部题总分计算。
- AC-03（`用户要求`）：编辑器"结果卡"面板用规则列表替换现有"分数区间"UI。新增规则时自动带一行空条件，可在该行切换条件类型（选项 / 分数）后再填具体字段。标题必填，说明可选；拖拽改变规则顺序；未填完的条件原位标红并在保存时逐条提示；空规则（无任何条件）拒绝保存；超过数量上限时提示并拒绝新增。
- AC-04（`用户要求`）：允许分数范围重叠。编辑器在两种情形下给出"不会被命中"提示：一条规则只有分数条件、且被前面只有分数条件的规则完全覆盖；两条规则的选项条件完全相同、且后者的分数范围被前者包含。带不同选项条件的规则之间不做覆盖检查；提示不阻塞保存。
- AC-05（`用户要求`）：提供两个快捷生成入口。"按分数分档"：选线（无分支问卷只有"全部题"），填若干分界点，生成相邻的分数区间规则。"按某题分类"：选一道单选题，每个选项生成一条带该选项条件的规则，标题默认取选项文本，可改。生成的规则追加在列表末尾（`fallback` 之前），不覆盖已有规则。
- AC-06（`建议采纳`）：删除题目、选项或答题线时，所有引用它们的 `optionScores` 和规则条件自动移除；移除后变空的规则按 AC-03 标红，不自动删除规则本身。历史因残留分值无法保存的问卷在迁移后自动可保存。
- AC-07（`建议采纳`）：编辑器提供试算入口，试答一组答案，显示命中的规则（或 `fallback`）、每条条件的满足/未满足标记、使用到的线分数。试算不写库，不影响已发布规则。
- AC-08（`用户要求`）：后端保存与发布使用同一份共享校验函数拒绝非法规则；已发布规则存在 `page.result_config` JSON 列，JSON 内容按新结构保存，不新增列。
- AC-09（`用户要求`）：前向迁移 `packages/server/src/migrations/2026-11-16-questionnaire-rules.sql` 把 `draft` JSON 中 `resultConfig` 以及 `page.result_config` 的 `ranges` 换算成等价 `rules`（每个区间转成一条分数条件为 `{ lineId: 'all', min, max }` 的规则，顺序和标题、说明沿用；`fallback` 保持）。迁移可重放、支持撤销（撤销仅限尚未写入新结构且显式授权时），应用启动不自动迁移。同一换算函数用在 AI 草稿接口的输出上，AI 接口本身不改。
- AC-10（`用户要求`）：统计页"结果统计"Tab 按新规则重算分布：每条规则显示标题、条件文字、命中人数、占全部答卷比例；`fallback` 作为最后一行，不拆分。规则数超过 5 条时默认只显示命中人数前五，其余折叠、可展开。分母保持全部答卷，和现在一致。
- AC-11（`建议采纳`）：保存、发布、复制、统计接口继续校验 JWT 和问卷归属；未登录、过期 JWT、跨账号访问被拒绝；已有答卷时保存和发布仍拒绝覆盖，不改变现有数据。

## 验收方式

`A 人工验收`。Agent 跑机器门、AC-01/02/08/09/11 的服务端失败路径和共享函数单测、迁移脚本的 SQL 测试和最终代码审查；编辑器规则配置体验、试算、快捷生成、统计页展示由用户在真实页面确认。

## 结构与契约

- 共享类型 `QuestionnaireResultConfig`：`{ enabled, optionScores, rules, fallback }`；`rules[].conditions[]` 为选项或分数条件（AC-01、AC-02）。
- 共享函数：`calculateQuestionnaireResult` 改用规则匹配；`questionnaireResultError` 校验规则；新增 `questionnaireRuleCoverageWarnings`（AC-04）与 `migrateRangesToRules`（AC-09、AI 换算）。
- 表 `page` 的 `result_config` 列不变，JSON 内容按新结构保存；新迁移 `packages/server/src/migrations/2026-11-16-questionnaire-rules.sql` 换算历史行（AC-08、AC-09）。
- 创建者 `QuestionnaireStatistics.resultConfig` 跟随共享类型变更；公开问卷响应仍不含规则（AC-10）。
- 管理端：结果卡面板替换为规则列表；新增试算入口与两个快捷生成弹窗（AC-03、AC-05、AC-07）。
- 统计页：结果统计 Tab 按规则展示与折叠（AC-10）。

## 涉及的当前事实

- [`questionnaire-design.md`「编辑与草稿」](../../specs/questionnaire-design.md#编辑与草稿)：结果卡规则编辑、试算与试算边界。
- [`questionnaire-design.md`「发布」](../../specs/questionnaire-design.md#发布)：规则快照与复制。
- [`questionnaire-design.md`「数据契约（归档时再生成）」](../../specs/questionnaire-design.md#数据契约归档时再生成)：`QuestionnaireResultConfig` 新结构。
- [`frontend.md`「状态与组件体系」](../../specs/frontend.md#状态与组件体系)：规则面板、试算与快捷生成。
- [`backend.md`「数据契约（归档时再生成）」](../../specs/backend.md#数据契约归档时再生成)：`page.result_config` 新结构及迁移。
- [`data-statistics.md`「页面行为」](../../specs/data-statistics.md#页面行为)、[「聚合语义」](../../specs/data-statistics.md#聚合语义)、[「数据契约（归档时再生成）」](../../specs/data-statistics.md#数据契约归档时再生成)：结果统计 Tab 新展示方式。

## 依赖

- LC-011：`packages/share/src/types/entity/questionnaire.ts`、`packages/share/src/utils/questionnaireBranching.ts`

## 批准记录

- 批准依据：`2026-11-16` 用户在本会话说"建议的都采纳，落盘"，批准本规格全部 AC 与计划任务表。
- 批准时间：`2026-11-16`
- 特殊授权：用户授权提交本次 LC-012 文档；实施阶段的代码提交、推送与发布仍须另行授权。
