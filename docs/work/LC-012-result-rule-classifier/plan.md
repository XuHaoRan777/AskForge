# 问卷结果分类规则 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：已完成
- 阻塞：无
- 下一步：无

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | 共享类型、规则匹配、校验、覆盖提示与迁移函数及单测 | `done` | AC-01、AC-02、AC-04、AC-09（换算函数）；共享函数单测 |
| T02 | 后端持久化、保存/发布校验、历史数据迁移脚本与 AI 草稿换算 | `done` | AC-08、AC-09、AC-11；服务端测试与 SQL 测试 |
| T03 | 编辑器结果卡面板规则列表（含条件编辑、拖拽、标红、试算） | `done` | AC-03、AC-07；编辑器交互测试、client-lint |
| T04 | "按分数分档""按某题分类"两个快捷生成弹窗 | `done` | AC-05；快捷生成测试、client-lint |
| T05 | 删除题/选项/线时自动清理 optionScores 与规则条件 | `done` | AC-06；题/选项/线删除回归测试、client-lint |
| T06 | 统计页"结果统计"Tab 按规则展示与折叠 | `done` | AC-10；统计页测试、client-lint/build |
| T07 | 最终代码审查 | `done` | 全量机器门、独立审查 |

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| T01 | `passed` | `python scripts/gate.py share-build`; `pnpm --filter @lowcode/client test -- src/utils/questionnaireBranching.test.ts src/utils/questionnaireResults.test.ts` | `packages/share/src/utils/questionnaireResults.ts`; `packages/share/src/utils/questionnaireBranching.ts`; `packages/client/src/utils/questionnaireResults.test.ts` | 共享结果类型、按路径计算首条命中、严格校验、覆盖提示、旧区间换算和复制映射；share-build 通过，分支与结果共享函数 13 项通过 |
| T02 | `passed` | `python scripts/gate.py share-build`; `python scripts/gate.py server-build server-test`; `node --env-file=.env.development --experimental-vm-modules node_modules/jest/bin/jest.js src/low-code/questionnaire-ai-results.integration.spec.ts src/low-code/questionnaire-results.spec.ts --runInBand`; `node --env-file=.env.development --experimental-vm-modules node_modules/jest/bin/jest.js src/low-code/low-code.controller.spec.ts --runInBand`; `node --env-file=.env.development --experimental-vm-modules node_modules/jest/bin/jest.js src/low-code/questionnaire-management.spec.ts src/low-code/questionnaire-branching.integration.spec.ts --runInBand`; `pnpm --filter @lowcode/client test -- src/pages/editor/AiDraftButton.test.tsx` | `packages/server/src/migrations/2026-11-16-questionnaire-rules.sql`; `packages/server/src/low-code/questionnaire-management.ts`; `packages/server/src/low-code/low-code.service.ts`; `packages/server/src/low-code/questionnaire-ai-results.ts`; `packages/server/src/low-code/questionnaire-results.spec.ts`; `packages/client/src/pages/editor/AiDraftButton.tsx` | share/server 构建及服务端测试门通过；AI/结果/迁移 MySQL 集成 9 项、认证 HTTP 24 项、管理/分支 MySQL 集成 5 项、AI 页面 15 项通过。迁移测试在事务内验证两次重放和旧分值清理后回滚，测试账号数据按测试清理。后续 client-build 发现 AI ranges 编辑器误引用新共享类型的已删除 ranges 字段，T03 期间改为使用 AI 响应类型并由最终 client-build 验证通过 |
| T03 | `passed` | `pnpm --filter @lowcode/client test -- src/pages/editor/ResultFields.test.tsx`; `python scripts/gate.py client-lint` | `packages/client/src/pages/editor/rightpanel/ResultFields.tsx`; `packages/client/src/pages/editor/rightpanel/ResultRuleSortable.tsx`; `packages/client/src/pages/editor/header/Center.tsx`; `packages/client/src/pages/editor/ResultFields.test.tsx`; `packages/client/src/pages/editor/editor.css` | 新增空条件、切换按线分数条件、试算命中与各线分数、保存列出全部未完成条件的 3 项测试通过，client-lint 通过。首次测试因 jsdom 缺少 matchMedia/ResizeObserver 修正测试 polyfill 后通过；client-build 曾被 T06 旧 ranges 引用阻塞，现已在 T06 通过全包门验证 |
| T04 | `passed` | `pnpm --filter @lowcode/client test -- src/pages/editor/ResultFields.test.tsx`; `python scripts/gate.py client-lint` | `packages/client/src/pages/editor/rightpanel/ResultFields.tsx`; `packages/client/src/pages/editor/ResultFields.test.tsx`; `packages/client/src/pages/editor/editor.css` | 7 项测试验证分界点排序后追加相邻分数规则、按题逐选项生成可编辑标题、无分支只显示全部题、超过 20 条时拒绝生成，client-lint 通过。首次测试因遗漏 antd `Space` 导入在渲染阶段失败，补齐 import 后通过；client-build 已在 T06 通过 |
| T05 | `passed` | `pnpm --filter @lowcode/client test -- src/pages/editor/EditorBranchControls.test.tsx`; `pnpm --filter @lowcode/client test -- src/pages/editor/EditorBranching.test.tsx`; `python scripts/gate.py client-lint` | `packages/client/src/hooks/useStoreComponents.ts`; `packages/client/src/components/lowCodeComponents/utils/components.tsx`; `packages/client/src/components/lowCodeComponents/lowCodeRadio/RadioComponentProps.tsx`; `packages/client/src/components/lowCodeComponents/lowCodeCheckbox/CheckboxComponentProps.tsx`; `packages/client/src/components/lowCodeComponents/lwoCodeSelect/SelectComponentProps.tsx`; `packages/client/src/pages/editor/EditorBranchControls.test.tsx`; `packages/client/src/pages/editor/EditorBranching.test.tsx` | 20 项测试通过（选项编辑 15、答题线/题目删除 5）；删除选项、题目、答题线会清理关联分值和规则条件，未删条件与空规则保留，client-lint 通过 |
| T06 | `passed` | `pnpm --filter @lowcode/client test -- src/pages/statisticsHome.test.tsx`; `python scripts/gate.py client-lint client-build` | `packages/client/src/pages/statistics/ResultStatistics.tsx`; `packages/client/src/pages/statisticsHome.test.tsx` | 15 项测试通过：按规则条件重算结果、全部答卷作分母、fallback 最后一行、超过 5 条按命中人数取前五并展开其余规则、答题线条件使用分支分数。首次 client-build 发现统计契约 `branching` 可为 null，共享计算函数只接受缺省值；调用处将 null 归一为 undefined 后 client-lint/build 均通过 |
| T07 | `passed` | `python scripts/gate.py`; `node --env-file=.env.development --experimental-vm-modules node_modules/jest/bin/jest.js src/low-code/questionnaire-results.spec.ts --runInBand` | `packages/share/src/utils/questionnaireResults.ts`; `packages/server/src/low-code/questionnaire-results.spec.ts` | 代码提交 `dba5f4b` 后全量 8 门均通过；结果集成测试 7 项通过（含无分支 `main` 线复制/发布/统计回归） |
| T07（人工交接） | `passed` | `用户真实页面验收 AC-03/05/07/10` | `packages/client/src/pages/editor/rightpanel/ResultFields.tsx`; `packages/client/src/pages/statistics/ResultStatistics.tsx` | 用户原话：“我已测试，归档提交推送”；确认规则编辑、快捷生成、试算和统计展示通过 |
| T07（归档文档） | `passed` | `python scripts/gate.py docs`; `git diff --check` | `docs/specs/questionnaire-design.md`; `docs/specs/frontend.md`; `docs/specs/backend.md`; `docs/specs/data-statistics.md`; `docs/backlog.md` | Promote 后文档校验和差异空白检查通过 |
| T07（最终代码审查） | `passed` | `独立 Subagent；修复后仅复核该 finding` | `docs/howto/final-review.md`; `packages/share/src/utils/questionnaireResults.ts`; `packages/server/src/low-code/questionnaire-results.spec.ts` | 独立 Subagent 按七个失败域审查 `spec.md`、`plan.md` 和完整差异，首轮发现 1 项 T02 finding；修复后针对该项复核通过，其他失败域无 finding |
| T07（finding 补审） | `passed` | `dba5f4b` | `packages/share/src/utils/questionnaireResults.ts`; `packages/server/src/low-code/questionnaire-results.spec.ts` | 独立 Subagent 只读复核无分支 `main` 映射 finding，确认关闭；对应集成测试已在 T07 全量门前运行通过 |

## 交接

- 和讨论时不一样的：独立审查发现无分支问卷的隐式 `main` 分数条件无法随复制/发布映射；已保留 `main` 并补端到端回归测试。
- 需要你测的：在真实管理端给单选题配置分值和 `主线` 分数规则，分别试算命中与 fallback；使用“按分数分档”和“按某题分类”生成并编辑规则；保存后复制、发布；在统计页核对条件、命中人数/全部答卷比例、fallback 末行及超过 5 条时的折叠和展开。确认无分支的 `main` 规则复制、发布后仍能试算命中。

## 回修

| 日期 | 反馈 | 改动 | 提交 |
| --- | --- | --- | --- |
| `2026-11-16` | 用户原话：“我已测试，归档提交推送” | 提交已完成功能与测试，无新增业务改动 | `dba5f4b` |

## 决策与偏差

- `2026-11-16`：用户选定"条件规则 + 分数条件"模型，规则按顺序匹配、条件之间只有"且"；分数条件按线计分，默认全部题；没走过线/题的人视为条件不满足。
- `2026-11-16`：旧的"分数区间"换算成规则（一次前向迁移），共享类型只保留规则结构；AI 草稿接口不改，输出经同一换算函数。
- `2026-11-16`：允许分数范围重叠；只在"规则只有分数条件、被前面只有分数条件的规则完全覆盖"和"两条规则选项条件完全相同、后者分数范围被前者包含"两种情形下给出提示，不阻塞保存。
- `2026-11-16`：新增规则自动带一行空条件；删除题/选项/线时自动移除引用它们的分值与规则条件，不再要求手动清理；规则数量上限 20 条（不含 fallback）。
- `2026-11-16`：加入"按分数分档""按某题分类"两个快捷生成入口，生成规则追加在列表末尾（fallback 之前），不覆盖已有规则。
