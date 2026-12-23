# 访问者识别 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：归档提交完成
- 阻塞：无
- 下一步：无。

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | 共享类型新增 visitorId 与 UUID 校验函数及单测 | `done` | AC-04；共享单测 |
| T02 | 后端两个接口切换到访客 UUID，补 UUID 失败路径、覆盖与独立新增、历史哈希不撞号、问卷状态保护测试 | `done` | AC-02、AC-03、AC-05、AC-07、AC-08；服务端单元与集成测试 |
| T03 | 发布端 visitorId 工具与提交/查询调用改造，含无痕降级 | `done` | AC-01、AC-06；发布端交互测试与 release-build |
| T04 | 最终代码审查 | `done` | 全量机器门、独立审查 |

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| T01 | passed | `python scripts/gate.py share-build server-test` | `packages/share/src/utils/questionnaireVisitor.ts` | `isQuestionnaireVisitorId` 严格接受 UUID v4；测试放入现有后端 Jest 设施，验证 share 公开导出契约。 |
| T03 | passed | `python scripts/gate.py release-build` | `packages/release/src/utils/visitorId.ts` | 发布端生产构建通过；本次没有既有发布端交互测试设施，真实浏览器多访客场景留给方式 A 人工验收。 |
| T02 | passed | 用户真实页面验收 | `docs/work/LC-014-visitor-identity/spec.md` | 用户于 `2026-11-17` 确认“已测试，归档提交推送”；方式 A 人工验收通过。此前本机数据库集成套件因 `MYSQL_HOST` 未配置跳过。 |
| T04 | passed | `python scripts/gate.py`；独立 Subagent 审查 | `docs/work/LC-014-visitor-identity/spec.md` | 全量 8 门通过，独立审查未发现 LC-014 范围问题；归档门在提交后干净工作树复核。 |

## 交接

- 和讨论时不一样的：无。
- 需要你测的：已完成。用户确认“已测试，归档提交推送”。

## 回修

| 日期 | 反馈 | 改动 | 提交 |
| --- | --- | --- | --- |

## 决策与偏差

- `2026-11-17`：用户选择"防止丢数据"而非"防止刷票"；访客识别改用浏览器本地 UUID，所有问卷共用一个 ID，取代 IP + UA 哈希。
- `2026-11-17`：历史答卷 `user` 不迁移，接受上线后历史访客可再次提交；无痕或禁用存储时每次会话生成新 ID。
- `2026-11-17`：用户决定所有输入题保持必填，不做题目选填开关；原规划的必填单元取消，本单元沿用 LC-014 编号。
