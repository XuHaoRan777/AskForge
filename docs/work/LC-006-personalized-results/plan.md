# 个性化结果卡 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：无（T01～T04完成）
- 阻塞：无，网络恢复后已补推交付提交。
- 交付提交：`a7df016`（个性化结果卡实现、测试及事实同步）；下游 LC-007。
- 下一步：无，已随 LC-004～LC-008 接力线归档。

Preflight：核对复制时的组件 ID 重建、发布组件 ID 分配和当前成功/posted 行为；只读检查非生产库 page 行数及待加列状态。现有启动入口与配置须可用，使用可删除的本任务问卷验收分数和提交，不读取既有答卷。

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | 定义评分契约、共享算法与发布规则列 | `done` | 无，机器门；resultConfig、评分/区间函数、page.result_config 及新迁移，对应 AC-01、02、03、06；share 先构建 |
| T02 | 创建者配置、试算并保存有效规则 | `done` | AC-01、02、03：单/多选、零分、区间端点/空档、非法规则拒绝和原内容保留的独立验收 |
| T03 | 复制发布后，成功提交显示对应结果卡 | `done` | AC-04、05、06：试算与实际提交一致、复制/发布映射、两种填写模式、失败/重复访问、快照隔离与迁移证据 |
| T04 | 最终代码审查 | `done` | 受影响模块机器门各一次、事实同步；未参与实现的上下文按 docs/howto/final-review.md 审完整 diff、映射与边界证据 |

## 验证与接力

计分与区间边界用仓库现有测试设施取证；发布链路由独立 Agent 在实际页面确认。只记录对应 AC 的证据，测试问卷及答卷在任务 done 前清理。通过最终审查、提交推送并确认干净后保持 verified/active，按 [接力入口](../../howto/showcase-relay.md) 创建 LC-007 本地会话。

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| Preflight | passed | `python scripts/validate_docs.py`、`git status --short`、上游提交与依赖核对、开发库只读查询 | `packages/server/src/low-code/` | 文档 0 问题，master 与 origin/master 均为 8de238e，工作树干净；LC-005 verified；page 共 7 行，result_config 尚不存在；未读取既有答卷。复制与发布均重建组件 ID，posted 仅布尔状态。 |
| T01 | passed | `pnpm --filter @lowcode/share build`；server `pnpm exec tsc --noEmit`；加载开发配置运行 `questionnaire-results.spec.ts` | `packages/server/src/low-code/questionnaire-results.spec.ts` | share 构建通过；计分/去重/端点/空档及迁移 2 测试通过；新增可空 JSON 列，page 仍为 7 行，既有列值均 NULL；未写测试问卷。 |
| T02 AC-01 | passed | 独立 Agent 实际页面保存与刷新回读；`questionnaire-results.spec.ts` | `docs/work/LC-006-personalized-results/evidence/t02-saved-reload.jpg` | /#/editor/150 开关有效，合法说明修改保存重进保留；已恢复初始规则。 |
| T02 AC-02 | passed | 独立 Agent 试算；加载开发配置运行 `questionnaire-results.spec.ts`（3/3） | `docs/work/LC-006-personalized-results/evidence/t02-restored-default70.jpg` | 默认70、多选100上端点、未配置0分、50默认结果；测试覆盖ID匹配、去重、文本不计分及下拉多选。 |
| T02 AC-03 | passed | 独立 Agent 非法区间保存与刷新；同一测试套件 | `docs/work/LC-006-personalized-results/evidence/t02-invalid-range.jpg` | 101>100就地提示且阻止保存，刷新云端仍70/100；服务端拒绝非法分值、重叠、重复与悬空且保留内容。150已按ID+owner+标题删除，组件/答卷0，page回7。 |
| T03 AC-04 | passed | 独立 Agent 在实际发布页提交、停止后重试与刷新 | `docs/work/LC-006-personalized-results/evidence/t03-submit-success60.jpg` | /submit/156：停止提交错误且答案保留、无卡、库中0答卷；恢复原页重试60分显示默认结果和暖色主题，刷新仅posted无分数；/submit/157逐题往返后同答案同60分默认结果；158关闭/159缺省提交均原成功提示无卡。六张T03截图已核对。 |
| T03 AC-05 | passed | server目录：`node --env-file=.env.development --experimental-vm-modules node_modules/jest/bin/jest.js questionnaire-results.spec.ts --runInBand`，独立 Agent 同命令复核（4/4） | `packages/server/src/low-code/questionnaire-results.spec.ts` | 共享函数、复制重建ID与发布/二次发布数据库ID改变后同答案仍70；编辑器试算与公开规则算法相同。 |
| T03 AC-06 | passed | 同一实库测试套件及初次前向迁移 | `packages/server/src/migrations/2026-11-09-questionnaire-results.sql` | 迁移可重放且行数不变；未发布规则保存不影响公开快照；公开投影无draft/account/答卷；提交后保存/发布均拒绝覆盖。测试owner自动清理并断言组件/答卷0；UI问卷156～159按ID+owner+标题删除，各1份测试答卷级联清理，组件/答卷均0，page回7；独立验收tab已关闭。 |
| T04 机器门 | passed | share `build`；client `lint`、`build`；server `build`、`test --runInBand`；release `build`；`python scripts/validate_docs.py`；`git diff --check` | `packages/server/src/low-code/questionnaire-results.spec.ts` | 构建和类型检查通过，client lint零警告；server普通全套7套25例通过、2套30例未加载环境而跳过，实库AC另由T03显式开发配置4/4取证。client保留既有大chunk提示。文档0问题。三端登记入口进程已Ctrl+C停止，3004/3006无监听。 |
| T04 最终审查 | passed | 独立 Subagent 按 `docs/howto/final-review.md` 审完整diff及5个新增文件；共享评分筛选测试1/1通过 | `packages/share/src/utils/questionnaireResults.ts` | 未参与实现的独立上下文；认证授权投影、越权/代理、并发幂等、解码序列化、迁移回滚、敏感日志、范围结构七域均通过；无finding。新增列及共享结构均对应AC，复核页面与实库证据，未重复写库。 |

## 回修

| 日期 | 反馈 | 改动 | 提交 |
| --- | --- | --- | --- |

## 决策与偏差

- 展示用得分由公开规则与本次答案在前端计算，规则本身公开；不把结果称作服务端认证成绩。
- 当前没有按访客恢复答卷的接口，因此重新访问只展示提交状态。

## 接力恢复（2026-11-09）

- 用户确认网络恢复后，`git ls-remote origin refs/heads/master` 确认远端仍为8de238e，随后 `git push origin master` 成功推送至a956e26。
- 功能、验收与审查结果保持有效；补正T04任务状态为done。本状态提交推送并核对远端后，按既有授权创建LC-007本地项目会话。
