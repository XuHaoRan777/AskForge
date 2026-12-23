# lowcode 工作单元索引

规则见 [`AGENTS.md`](../AGENTS.md) 第 3、6、10 节。本页四张表：上线所需能力（方向）、当前工作（活动单元）、待开单元（队列）、待人工验收（等用户）。修正模式的改动不在这里，在 [`testlog.md`](testlog.md)。

## 上线所需能力

用户可见能力的现状，不是任务表。待开单元只从这里派生；一项能力标 `有` 的依据是对应 `specs/` 小节，不是单元归档。

| 能力 | 现状 `有\|部分\|无` | 依据 / 缺口 |
| --- | --- | --- |
| 用户名/密码登录、图形验证码注册 | 有 | [`specs/frontend.md`](specs/frontend.md) 「管理端路由与登录入口」 |
| 微信扫码登录 | 无 | 登录页、后端接口和集成模块已移除，见 [`specs/frontend.md`](specs/frontend.md) 「没有的」 |
| 资源上传、删除、查询（OSS） | 有 | [`specs/backend.md`](specs/backend.md) 「Redis 与 OSS」 |
| 按问卷独立编辑、发布、提交 | 有 | [`specs/questionnaire-design.md`](specs/questionnaire-design.md)「编辑与草稿」「发布」 |
| 发布端渲染与提交去重 | 有 | 同一发布端域名下使用 localStorage UUID v4 区分访客，非登录态 |
| 提交数据表格、图表、Excel/Zip 导出 | 有 | [`specs/data-statistics.md`](specs/data-statistics.md)；按问卷统计，无分页 |
| 一账号多问卷 | 有 | [`specs/questionnaire-design.md`](specs/questionnaire-design.md)「发布」 |
| 已有答卷保护 | 有 | [`specs/questionnaire-design.md`](specs/questionnaire-design.md)「发布」；有答卷时拒绝覆盖，提示复制 |
| 题目必填/非必填配置 | 不做 | `2026-11-17` 用户决定所有输入题必填，需要时以"无""不了解"等选项表达 |
| 访问者识别不互相覆盖答卷 | 有 | 使用浏览器本地 UUID；清除存储或换设备可再次提交 |
| 密钥与外部服务配置环境变量化 | 有 | [`specs/backend.md`](specs/backend.md)「启动与全局行为」；统一模板与三端加载仍待建设 |

## 当前工作

由 `python scripts/validate_docs.py --sync-backlog` 按各 `plan.md` 生成，不手改；只列 `归档状态：active` 的单元，个数上限由校验器检查。

| ID | 工作单元 | 状态 | 依赖 | 下一步 |
| --- | --- | --- | --- | --- |

## 待开单元（未批准，按建议顺序）

编号在开单时分配。每项对应的当前事实见 [`specs/`](specs/README.md)。尚未获准编排的候选不创建 `docs/work/LC-*`；用户授权编排后可创建 draft 并登记“当前工作”，批准前不实施。

| 顺序 | 目标 | 前置 | 类型 |
| --- | --- | --- | --- |
| 1 | AI 生成问卷时可选生成答题分支：请求加 `generateBranching` 与支线数（1～3），模型按位置编号引用线，服务端校验失败只丢分支、题目回落主线；结果分类与分支同用时分数条件按实际路径计分；顺带把服务端 AI 超时从 60 秒调高（10 题加结果分类已到 35～39 秒） | 无；复用 LC-011 分支校验与路径计算 | 新能力 |
| — | 处理 `statisticsHome`「超过五条规则」、`AiDraftButton`、`PublishedBranching`、`ReleaseLifecycle` 的六项既存 client 测试失败（LC-017 发现，`8de147a` 已存在）；LC-017 不修 | 后续单元另行批准 | 测试维护 |

根目录 `note.md` 不作为范围来源。

## 待人工验收

方式 A 交接里「需要你测的」那一行登记在这里；用户一句确认即归档对应单元，不设集中验收单元。并行组的单元在集成单元合并后才登记（[`howto/parallel.md`](howto/parallel.md)）。

| 单元 / 任务 | 需要你测的 | 交接位置 |
| --- | --- | --- |

## 已归档

| ID | 工作单元 | 归档日期 | 提交 |
| --- | --- | --- | --- |
| LC-017 | [管理端基础视觉与问卷列表](work/LC-017-client-foundation-and-questionnaires/spec.md) | `2026-12-02` | 见本行 Git 历史 |
| LC-015 | [统计页答卷筛选与性能](work/LC-015-statistics-filter/spec.md) | `2026-11-17` | 见本行 Git 历史 |
| LC-014 | [访问者识别](work/LC-014-visitor-identity/spec.md) | `2026-11-17` | 见本行 Git 历史 |
| LC-013 | [AI 草稿合并调用](work/LC-013-ai-draft-merge/spec.md) | `2026-11-17` | 见本行 Git 历史 |
| LC-012 | [问卷结果分类规则](work/LC-012-result-rule-classifier/spec.md) | `2026-11-16` | 见本行 Git 历史 |
| LC-011 | [问卷答题分支](work/LC-011-questionnaire-branching/spec.md) | `2026-11-16` | 见本行 Git 历史 |
| LC-003 | [client 管理端整体视觉与响应式体验](work/LC-003-client-visual-refresh/spec.md) | `2026-11-14` | `f127301`、见本行 Git 历史 |
| LC-009 | [问卷欢迎页、填写页与结束页](work/LC-009-questionnaire-lifecycle/spec.md) | `2026-11-12` | `8967b9d`、见本行 Git 历史 |
| LC-010 | [AI 问卷草稿、页面文案与结果分类](work/LC-010-ai-draft-enhancement/spec.md) | `2026-11-12` | `b7aa526`、见本行 Git 历史 |
| LC-004 | [品牌主题套装](work/LC-004-brand-themes/spec.md) | `2026-11-10` | `984f305` |
| LC-005 | [发布端逐题式填写](work/LC-005-stepwise-filling/spec.md) | `2026-11-10` | `627c44f` |
| LC-006 | [个性化结果卡](work/LC-006-personalized-results/spec.md) | `2026-11-10` | `a7df016` |
| LC-007 | [统计摘要与手动刷新](work/LC-007-statistics-summary/spec.md) | `2026-11-10` | 见本行 Git 历史 |
| LC-008 | [AI 生成可编辑草稿](work/LC-008-ai-questionnaire-draft/spec.md) | `2026-11-10` | `4ff6d59`、`b22da86` |
| LC-002 | [个人资料与 OSS 头像上传](work/LC-002-user-avatar/spec.md) | `2026-10-19` | 07021b6 |
