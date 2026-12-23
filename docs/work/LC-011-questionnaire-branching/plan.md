# 问卷答题分支 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：完成方式 A 人工验收与归档
- 阻塞：无
- 下一步：已归档；后续反馈按修正模式处理。初始实现提交为 384dfe8，本次回修提交为 c785e29、4648816、4d9a056、e93bf28，全量机器门通过

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | 共享分支类型、路径计算、校验与重映射函数及单测 | `done` | AC-02；共享函数单测 |
| T02 | 后端分支快照列与迁移、保存/发布校验、复制与发布映射 | `done` | AC-07（配置校验）、AC-08、AC-10；服务端测试 |
| T03 | 服务端提交按路径校验 | `done` | AC-06（服务端）、AC-07（提交）；服务端测试 |
| T04 | 编辑器答题线页签与线管理 | `done` | AC-01、AC-03；机器门 |
| T05 | 选项跳转下拉、线"答完后"设置与画布标记 | `done` | AC-04；机器门 |
| T06 | 发布端与预览按路径渲染两种模式并裁剪提交体 | `done` | AC-05、AC-06（发布端）；机器门 |
| T07 | 统计接口到达人数与统计页分母口径 | `done` | AC-09；服务端测试 |
| T08 | 最终代码审查 | `done` | 全量机器门、独立审查 |

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| T01 | `passed` | `pnpm --filter @lowcode/client test -- src/utils/questionnaireBranching.test.ts`; `python scripts/gate.py share-build` | `packages/share/src/utils/questionnaireBranching.ts`; `packages/client/src/utils/questionnaireBranching.test.ts` | 共享路径函数 8 项测试通过；share-build 门通过；按用户澄清改为每次从主线重放 |
| T02 | `passed` | `python scripts/gate.py server-build server-test`; `node --env-file=.env.development --experimental-vm-modules node_modules/jest/bin/jest.js src/low-code/questionnaire-branching.integration.spec.ts --runInBand`; `pnpm --filter @lowcode/server test -- questionnaire-branching.spec.ts --runInBand`; `node --env-file=.env.development --experimental-vm-modules node_modules/jest/bin/jest.js src/low-code/low-code.controller.spec.ts --runInBand` | `packages/server/src/migrations/2026-11-15-questionnaire-branching.sql`; `packages/server/src/low-code/questionnaire-branching.integration.spec.ts`; `packages/server/src/low-code/low-code.controller.spec.ts`; `packages/server/src/low-code/questionnaire-branching.spec.ts` | 构建与服务端测试门通过；分支管理、统计与提交共 14 项通过，包含 AC-10 跨账号读取/保存/复制/发布/统计拒绝、已有答卷时保存/发布拒绝并保留原数据共 7 项。Node 命令在 packages/server 执行；本地 loopback 开发 MySQL 的迁移重放、旧行 NULL、真实保存/复制/发布与草稿隔离 2 项通过；按测试 ID 和测试账号清理，断言无残留。认证文件 24 项通过，其中 22 项为匿名、无效与过期会话 HTTP 用例 |
| T03 | `passed` | `python scripts/gate.py server-build server-test` | `packages/server/src/low-code/questionnaire-branching.spec.ts` | 新增路径外答案、缺题、空值、重复题与非法选项拒绝及纠正后重试；选项结束、支线结束、返回主线均接受；构建与服务端测试门通过 |
| T04 | `passed` | `pnpm --filter @lowcode/client test -- src/pages/editor/EditorBranching.test.tsx`; `python scripts/gate.py client-lint client-build` | `packages/client/src/pages/editor/EditorBranching.test.tsx` | 3 项线管理测试通过；新建、重命名、引用阻止删除、连同组件删除及线内排序；已核对代理实际 diff 与机器门结果 |
| T05 | `passed` | `pnpm --filter @lowcode/client test -- src/pages/editor/EditorBranchControls.test.tsx`; `python scripts/gate.py client-lint client-build` | `packages/client/src/pages/editor/EditorBranchControls.test.tsx` | 12 项控件及保存发布校验测试通过；补齐旧草稿首次跳转时建立主线；已核对代理实际 diff 与机器门结果 |
| T06 | `passed` | `pnpm --filter @lowcode/client test -- src/pages/editor/DraftPreviewBranching.test.tsx src/pages/editor/PublishedBranching.test.tsx`; `python scripts/gate.py client-lint client-build release-build` | `packages/client/src/pages/editor/DraftPreviewBranching.test.tsx`; `packages/client/src/pages/editor/PublishedBranching.test.tsx` | 3 项预览与发布路径测试通过；整页切换路径后答案保留，逐题动态前进，发布提交体裁剪为当前路径；三项机器门通过 |
| T07 | `passed` | `pnpm --filter @lowcode/client test -- src/pages/statisticsHome.test.tsx`; `python scripts/gate.py server-build server-test client-lint client-build release-build` | `packages/server/src/low-code/questionnaire-branching.spec.ts`; `packages/client/src/pages/statisticsHome.test.tsx` | 服务端按两份答卷重算到达人数为主线题 2、支线题 1；统计页显示到达人数并以到达人数作分母，13 项页面测试通过 |
| 方式 A | `passed` | 用户确认 | `docs/work/LC-011-questionnaire-branching/plan.md` | 用户确认“测试支线没问题，样式先这样吧，归档提交推送。”并接受当前样式。Agent 未完成单独的 320px 浏览器目测；用户确认按当前样式收尾 |
| T08 | `passed` | `python scripts/gate.py`; 独立 Subagent 审查及 AC-10 finding 复核 | `docs/howto/final-review.md`; `packages/server/src/low-code/low-code.controller.spec.ts` | 独立 Subagent 完成七个失败域审查，唯一 finding 为认证 HTTP 证据缺失；实际运行后复核关闭。补齐迁移与权限行为测试并提交为 384dfe8 后，全量机器门 8/8 通过；本次编辑器回修在 `e93bf28` 后再次全量机器门 8/8 通过 |

## 交接

- 和讨论时不一样的：无。
- 需要你测的：在管理端 http://localhost:3004/#/questionnaires 的编辑器中配置主线和支线、选项跳转与线完成行为，保存并发布；在试答与发布页面检查选项改动后的路径、已填支线答案保留、整页与逐题模式、提前结束和线结束；在统计页核对题目到达人数及选项比例分母。本任务启动的管理端 3004（父进程 33816）、后端 3005（终端 80374）、发布端 3006（终端 25973）为人工验收保留，验收完成后清理；全量构建后已重启后端恢复监听。

## 回修

| 日期 | 反馈 | 改动 | 提交 |
| --- | --- | --- | --- |
| `2026-11-15` | “编辑页底部需要优化，主页以及其他分支需要放在一个下拉框内，下拉框右边是新建分支按钮” | AC-03、AC-04 展示变化（不涉及 AC 产品行为改动）：答题线 Tabs 改为下拉选择，新建/重命名/删除收在同一行；主线不显示线完成控件，支线在题目列表末显示实际返回位置或结束说明及可切换去向。分支数据结构、路径计算、保存/发布校验、复制与发布映射未改。两份编辑器测试 18 项通过，类型修正后控制测试 14 项通过；提交后 client-lint/client-build 门通过。 | `c785e29`、`4648816`、`b043150` |
| `2026-11-16` | “填写页的底部，在支线的时候也可以改为一行，现在换到支线就两行”；“加上这个提醒的，这次一起调整吧” | AC-04 展示调整，不改产品行为：将答题线管理与受控的“答完后”去向 Select 合并为一行，窄屏仅允许去向部分整体换行；在填写页支线题目末尾增加与当前 `onFinish` 同步的只读结尾说明。分支数据、路径、校验、复制、预览与发布端逻辑未改。`EditorBranchControls.test.tsx` 14 项通过，提交后 client-lint/client-build 门通过。 | `4d9a056`、`fde6095` |
| `2026-11-16` | “没有合并一行，而且支线的删除按钮没了” | AC-04 展示调整，不改产品行为。根因是控件总宽超过画布栏的 380px，导致删除按钮被裁掉、去向 Select 被挤到第二行；改用紧凑的单行布局，将重命名和删除收进支线操作菜单，去向 Select 改为短选中标签。分支数据、路径、校验与映射未改。两个编辑器测试文件 18 项通过；提交后 client-lint/client-build 门通过，并在 `e93bf28` 后全量 8/8 门通过。 | `e93bf28` |

## 决策与偏差

- `2026-11-15`：用户确定分支模型为主线加支线、选项指向线或结束、各线记录进度、已答完的线（含主线）不可再进入、线答完默认回到来源线；任何方式结束均为完整提交；仅单选题与单选下拉可设跳转；编辑器每条线一个页签，样式布局实现后再调。
- `2026-11-15`：放弃布尔"显示条件"与"只能向后指"的约束；不做成环检查，由"已答完的线不可再进入"保证终止。
- `2026-11-15`：用户补充确认，删除未被选项引用的支线时一并删除该线上的组件。
- `2026-11-15`：用户明确 AC-02：每次重算从主线第一题用当前答案完整重放，线内进度与已完成状态只在本次计算内记录；已填支线连同保留答案显示；同次计算内已答完的线不可再次进入；遇到配置了跳转且未作答的单选题（含单选下拉）停止。已在 AC-02 后注明，共享算法据此修正。
- `2026-11-15`：本次实现和验证完成后，用户回复“授权提交”，授权提交本次 LC-011 代码改动；真实页面人工验收仍待确认。
- `2026-11-15`：结果卡维度分类等分支完成后单独讨论；提前结束对总分分类的影响留到那时处理。
- `2026-11-16`：执行归档时发现 `docs/howto/archive.md` 记录的 `--archive-gate` 参数不受 `scripts/gate.py` 支持；已将说明改为受支持的 `--status` 判定加干净工作树检查，不影响产品行为。
