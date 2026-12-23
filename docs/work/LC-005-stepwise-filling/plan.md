# 发布端逐题式填写 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：全部完成
- 阻塞：无。
- 已交付：逐题模式保存与发布快照、逐题填写与统一提交、失败保值重试及整页兼容；AC-01～06 独立验收与最终审查通过。
- 交付提交：`627c44f`，已推送 origin/master。
- 下一步：无，已随 LC-004～LC-008 接力线归档。

Preflight：核对主题、输入类型集合、默认值字段和提交完整性规则；只读检查非生产库 page 行数及 fill_mode 列状态。确认现有启动入口、端口和演示账号可用；验收只用本任务问卷，完成后清理。

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | 定义填写模式与发布快照列 | `done` | 无，机器门；共享 fillMode、page.fill_mode 及新迁移，对应 AC-01、06；先构建 share |
| T02 | 创建者启用逐题并发布有序步骤 | `done` | AC-01、02、06：设置回读、复制/发布隔离、输入与展示组件分组、无输入问卷、旧数据及非法模式的独立验收 |
| T03 | 填写、回退、统一提交及失败恢复 | `done` | AC-03、04、05：保值与全量提交、失败重试/锁定、收集限制的仓库测试、桌面/窄屏与整页兼容证据 |
| T04 | 最终代码审查 | `done` | 受影响模块机器门各一次、当前事实同步；独立审查通过，无 finding |

## 验证与接力

使用仓库现有测试设施覆盖模式分组、提交守卫和失败保值；实际页面证据按对应 AC 记录。share 先构建，修复循环只跑类型检查与对应一个测试文件。全部通过、测试数据和本任务进程清理后提交推送；保持 verified/active，按 [接力入口](../../howto/showcase-relay.md) 创建 LC-006 本地新会话。

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| Preflight | `passed` | `python scripts/validate_docs.py`; `git status --short`; `git log -1`; 只读 MySQL 计数和列查询 | `packages/server/src/low-code/low-code.service.ts` | master 干净，HEAD=984f305，上游 verified 且依赖路径存在；page=7，fill_mode 列不存在；输入类型/默认值和完整性规则已核对。 |
| T01 | `passed` | `pnpm --filter @lowcode/share build`; `pnpm --filter @lowcode/server exec tsc --noEmit` | `packages/share/src/utils/questionnaireFilling.ts`; `packages/server/src/migrations/2026-11-09-questionnaire-fill-mode.sql` | 共享模式、分组工具及发布列声明完成；share 先构建，服务端类型检查通过；迁移实库执行归 T02 AC-06。 |
| T02 AC-01 | `passed` | 实库 questionnaire-filling.spec.ts；独立 Chrome UI 保存/刷新 | `packages/server/src/low-code/questionnaire-filling.spec.ts`; `docs/work/LC-005-stepwise-filling/evidence/acceptance.md` | 模式保存回读、复制和发布隔离通过；管理端刷新仍逐题。 |
| T02 AC-02 | `passed` | 仓库分组测试；独立 Chrome UI 144/147/148 | `packages/share/src/utils/questionnaireFilling.ts`; `docs/work/LC-005-stepwise-filling/evidence/acceptance.md` | 前、中展示跟随下一输入题，末尾展示留在5/5，题号与导航正确；纯展示保序，无进度/导航/提交。 |
| T02 AC-06 | `passed` | node --env-file=.env.development --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand questionnaire-filling.spec.ts（server） | `packages/server/src/migrations/2026-11-09-questionnaire-fill-mode.sql`; `packages/server/src/low-code/questionnaire-filling.spec.ts` | 4 tests通过，独立Agent复跑4/4；迁移执行/重放，原7行保留且默认all；非法保存/发布拒绝且原内容不变，旧请求all；测试行级联清理。 |
| T03 AC-03 | `passed` | 独立 Chrome UI 五输入往返/刷新；主只读数据库核对 | `docs/work/LC-005-stepwise-filling/evidence/acceptance.md` | 默认值五类可见；下一题空值拒绝、上一题不校验；往返保值、刷新1/5重置；末题前144答卷0，最终恰1份5项：姓名/介绍为最终填写值、b、[a,b]、[a]。 |
| T03 AC-04 | `passed` | 独立 Chrome UI 停止注入/恢复；实库 low-code.integration.spec.ts --testNamePattern="enforces minute-based" | `docs/work/LC-005-stepwise-filling/evidence/acceptance.md`; `packages/server/src/low-code/low-code.integration.spec.ts` | 提交中输入/导航/重新加载禁用；已停止失败显示原因并保留5/5和五值，恢复重试成功，刷新仍锁定。未开始/过期/停止页面无输入提交；实库1 test通过覆盖对应直接提交拒绝和边界恢复。 |
| T03 AC-05 | `passed` | 独立 Chrome UI 桌面及实际375 DOM尺寸/矩形/中心命中；client tsc/lint/build | `docs/work/LC-005-stepwise-filling/evidence/acceptance.md`; `packages/client/src/pages/editor/EditorHeader.tsx` | editor根宽375、模式位于14..357；发布148从1/5至5/5实际inner/client/scroll均375，末题上一题x36..109.78、提交121.78..209.56、下拉63.89..293.22，中心命中控件且无遮挡；整页146同屏五题，空值校验、完整提交及锁定通过。CDP截图连续超时，无落盘截图，以实际DOM证据验收。 |
| T04 机器门（预备） | `passed` | `pnpm --filter @lowcode/client lint`; `pnpm --filter @lowcode/client build`; `pnpm --filter @lowcode/server build`; `pnpm --filter @lowcode/server test --runInBand`; `pnpm --filter @lowcode/release build` | `packages/client`; `packages/server` | client lint/类型/构建、server、release 构建通过；普通套件 6 suites / 24 tests 通过，27 个需环境的测试跳过，不计作实库证据。client 现有大包告警不阻断构建。 |
| T04 最终审查 | `passed` | 按 `docs/howto/final-review.md` 审查完整 diff、三个新增文件、spec/plan 和相关调用链 | `docs/work/LC-005-stepwise-filling/plan.md` | 独立 Subagent filling_review，未参与实现；认证授权、越权、并发幂等、解码序列化、迁移回滚、敏感数据、范围结构七域均通过，无 finding。AC-04 实库测试确有直接拒绝和恢复边界断言；截图限制已如实登记。 |

## 清理

- 删除本任务144/146/147/148（同时匹配account7和LC005标题），每个组件/答卷均为0，page恢复基线7；未删除其他问卷。
- 三端本任务启动session90442/85428/74099已Ctrl+C退出；独立Agent关闭自己的验收tabs并恢复viewport。

## 实施记录

- AC-05 窄屏验收发现编辑器 Header 的 min-w-max 使 375px 页面根宽度溢出；改为内部横向滚动、各区不收缩。独立验收确认根 scrollWidth=375，模式控件位于14..357；修复后 client tsc、lint、build 均通过。

## 回修

| 日期 | 反馈 | 改动 | 提交 |
| --- | --- | --- | --- |

## 决策与偏差

- 仅改变呈现节奏与本地状态，不新增逐题提交 API 或答案持久化。
