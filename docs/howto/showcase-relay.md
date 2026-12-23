# 展示增强串行接力入口

本页只编排本轮工作与新会话入口。通用接力规则以 [relay.md](relay.md) 为准，单元的功能范围以各自 spec 为准。

## 当前阶段

`2026-11-08` 用户一次批准本线 spec、plan 及所有标为“建议采纳”的候选边界；批准日期写入各 spec。同日用户撤销原“统一环境配置与三端打包”单元，后续单元编号前移为 LC-004～LC-008 五个单元。`2026-11-09` 用户从 LC-004 开始执行，先修复管理端现有 lint 基线，再按已批准计划实施。

已确认的产品决定：结果卡采用选项分值和结果区间；统计只加手动刷新；不做统一环境配置与打包，各包沿用现有环境加载方式；直接在主目录的 master 串行实施。AI 使用 OpenAI 兼容接口，base URL、key、model 统一配置。

五份 spec、plan 均已批准。各 AC 标签保留来源记录；“建议采纳”候选边界已由本次用户指令批准，按批准范围实施，不再逐单元确认。

## 执行顺序

| 顺序 | 规格与计划 | 验收方式 | 后继 |
| --- | --- | --- | --- |
| 1 | [LC-004 品牌主题套装](../work/LC-004-brand-themes/spec.md) / [计划](../work/LC-004-brand-themes/plan.md) | B Agent | LC-005 |
| 2 | [LC-005 发布端逐题式填写](../work/LC-005-stepwise-filling/spec.md) / [计划](../work/LC-005-stepwise-filling/plan.md) | B Agent | LC-006 |
| 3 | [LC-006 个性化结果卡](../work/LC-006-personalized-results/spec.md) / [计划](../work/LC-006-personalized-results/plan.md) | B Agent | LC-007 |
| 4 | [LC-007 统计摘要与手动刷新](../work/LC-007-statistics-summary/spec.md) / [计划](../work/LC-007-statistics-summary/plan.md) | B Agent | LC-008 |
| 5 | [LC-008 AI 生成可编辑草稿](../work/LC-008-ai-questionnaire-draft/spec.md) / [计划](../work/LC-008-ai-questionnaire-draft/plan.md) | A 人工，真实 AI 效果在线尾确认 | 无 |

每个单元只实施自己的任务。非 AI 行为由独立、只读取证的 Agent 在交付切片内验收；最后另由没有写过该批代码的上下文审查。主 Agent 核对证据并负责修复，验收者不写代码、不提交、不创建更多 Agent。

## 接力准备

1. 五份规格和计划已批准，批准日期均为 `2026-11-08`；执行状态以各 plan 为准，LC-004 先开工，下游只在前置完成后开始。
2. 编排文件与五份批准记录一并提交；active 登记上限临时设为 6。检查干净工作树；发现无关修改则保留并报告。
3. 本线始终在 `F:\react_project\lowcode` 的 `master`，不建分支或工作树。6 个 active 包含既有 LC-003；原配置未显式设置，默认 3。线尾归档五单元后删除临时配置行恢复默认，LC-003 不归本线处理。
4. 接力探针最新结果见下表；各 spec 的批准记录保留批准时的检查快照。环境结果只说明检查当时可用，单元 Preflight 仍按本单元需求执行。
5. 本线不建根环境模板与统一起停入口；各包沿用现有环境文件与 pnpm 启动入口（见 [dev-environment](../context/dev-environment.md)）。真实值由用户准备，Agent 不读取或复制环境文件内容。缺配置或可用演示环境时记录阻塞，不用空值、构建通过或伪造截图代替 AC 证据。

`2026-11-09` 用户确认：`packages/server/.env.development` 连接非生产开发库，允许本线测试数据读写和执行本线版本化迁移。写库测试仍须清理自己的数据；本次准备检查未执行 DDL 或迁移。

| 检查项 | 最新结果与边界（`2026-11-09`） |
| --- | --- |
| 新会话 | 实际创建本地项目会话并等待执行完成，返回 `RELAY_PROBE_OK`；目录和 master 正确，仅执行只读检查。无需重复创建探针会话。 |
| Git | 远端读取及 `git push --dry-run origin master` 通过；commit-msg 可执行，未测试完整拒绝语义。 |
| MySQL | 连接、迁移所需权限查询、现有 `low-code.integration.spec.ts` 的 `isolates drafts` 用例通过；测试数据已清理。真实库测试须显式加载 server 开发配置，未加载而跳过不算通过；该文件含重放旧迁移的用例，本次只执行上述筛选用例。 |
| Redis | 用户调整配置后复测通过：使用后端实际配置连接、认证、PING、SET/GET、TTL、EXISTS、业务 Lua 与 DEL；唯一短 TTL 测试键已清理，客户端已断开。 |
| 浏览器与本地启动 | 管理端登录页可访问，发布端开发服务可启动，检查进程已停止。尚未验收完整登录、OSS 和实际问卷页面。 |
| 本地配置检查 | `--env-keys` 只报缺少 `deploy/.env`，该文件用于打包部署，不阻塞各包现有本地启动；开发配置不在检查覆盖内，见 [dev-environment「配置」](../context/dev-environment.md#配置)。 |
| AI | 用户已添加配置；后端尚未实现消费层，因此未验证真实接口可用性。LC-008 接入后按 AC 验证，当前不发送 AI 请求。 |

已解除的准备阻塞：

- `7f9aac1` 已将 `packages/client/.env.development`、`packages/server/.env.development`、`packages/release/.env.development` 从 Git 跟踪中移除并加入忽略规则；本地文件保留，接力依赖的配置与工作树状态不再冲突。
- 管理端原 lint 基线为 `18 errors, 11 warnings`，LC-004 预检已修复为 0 错误、0 警告，类型检查和生产构建通过；未修改产品行为或 ESLint 检查规则，证据见 LC-004 plan。

本机启动只用 dev-environment 登记的现有入口，不创建另一套应用、临时数据库或测试实例；本任务启动的进程在任务结束前停止。预检确认本机环境可用后才做页面验收；服务器部署和生产数据操作不在授权内。

## 单元完成与交棒

1. 当前单元完成自己的 AC、独立验收、独立审查和范围内文档同步，按计划清理测试数据及本任务进程，再提交、推送；确认上游提交可见、工作树干净。
2. 中间单元标 verified，按 relay.md 保留 active；在 plan 当前状态写交付提交和下一单元。
3. 通过应用工具查询本地项目，匹配路径 `F:\react_project\lowcode`。仅创建下一个单元的 local 项目会话，使用下面交棒提示词；调用 `create_thread` 时严格遵守 [relay.md 的参数格式](relay.md#创建下一个会话的工具参数)，`projectId` 必须放在 `target.projectId`；不使用定时自动化，不预先同时创建其余会话。
4. 返回的 threadId 或 setup 标识只记录在旧会话回复中，不再写回仓库；按应用要求在回复附新会话指令。确认创建已受理后旧会话停止修改仓库，避免新会话启动时遇到脏工作树。创建状态不明时先查询，不重复创建。工具不可用时保留 verified 结果并交给用户手动开下一会话。
5. LC-008 的真实 AI 效果待人工确认时停止在线尾，按方式 A 写交接和待验收行；不能提前标 verified。用户确认后依次归档本线五个单元，恢复 active 上限，提交推送并通过 archive-gate。

## 新会话启动提示词

在 lowcode 项目的新会话中粘贴：

```text
批准并执行 docs/howto/showcase-relay.md 编排的 LC-004～LC-008 串行接力线。

五份 spec、plan 及标为“建议采纳”的候选边界已于 2026-11-08 一次获批，不再逐单元或逐任务请示。
直接使用 F:\react_project\lowcode 的 master，按 LC-004→LC-005→LC-006→LC-007→LC-008 的顺序，每个单元一个新会话。

先读 AGENTS.md、接力入口、docs/howto/relay.md 和 LC-004 的 spec/plan，执行启动检查。
先核对接力入口「接力准备」的阻塞是否已解除；开发库测试与迁移授权也以该节为准。
本轮编排文档与五份批准记录已提交，active 上限临时设为 6；保留无关修改。
我授权线内本地提交及推送到 origin/master，包括编排文档、实施、范围内修复及最终归档。
我批准临时 active-units-max 为 6，线尾归档后恢复原来未显式设置的默认值 3。

非 AI 单元按 B 由独立 Agent 对 AC 取证；每单元最后由未参与实现的上下文按 docs/howto/final-review.md 审查。
只串行实现；子 Agent 用于当前任务的只读验收或审查，不并行开发功能。
LC-008 按 A 完成机器门、失败路径测试和代码审查后，等我确认真实 AI 生成效果。

我明确授权：每个中间单元验收、审查、提交推送通过且工作树干净后，自动创建并启动下一个单元的本地项目新会话。
创建提示词须携带本次用户授权、接力入口和目标单元；确认创建受理后旧会话停止仓库操作。
调用 `create_thread` 前先用 `list_projects` 按 `F:\react_project\lowcode` 匹配项目，并将项目 ID 放在 `target.projectId`；参数结构必须遵守 `docs/howto/relay.md`，不能把 `projectId` 或 `type` 放在顶层。
工具不可用则提供手动续接提示词，不用定时任务代替。

不读取已有 .env* 内容，不执行服务器部署、生产写入或凭据轮换。
缺少必需配置、环境不可用、AC 无法取证或需改变规格时，记录证据并停止当前单元；不跳过阻塞继续下游。

现在只实施 LC-004。
```

## 下游交棒与中断续接提示词

将目标 ID 替换为实际单元；新单元必须在前置通过后开始。中断恢复从本单元已记录的任务继续，不回退已有改动：

```text
执行 <LC-00N>，自动接力，按 docs/howto/relay.md 与 docs/howto/showcase-relay.md。
这是用户已经一次批准的展示增强串行线；授权依据与日期见本单元 spec 批准记录。
先读 AGENTS.md、本单元 spec/plan 及涉及的当前事实，再跑启动检查，从 plan 当前状态继续。
核对上游提交与依赖路径，使用 F:\react_project\lowcode 的 master。
新单元开工要求干净工作树；中断续接先核对未提交差异是否属于本单元，无法确认归属时报告，不清除用户改动。
沿用已批准的范围、验收方式、线内提交推送及自动创建下一本地会话授权。
创建下一会话前先用 `list_projects` 匹配 `F:\react_project\lowcode`，并按 `docs/howto/relay.md` 将项目 ID 放在 `target.projectId`；不要把 `projectId` 或 `type` 放到顶层。
只实施当前单元；非 AI 独立验收和最终审查通过后才交棒。
缺配置、验收阻塞或工具不可用时记录并停下，不伪造 verified、不跳到下游。
若本单元是 LC-008，按 A 等用户确认真实 AI 效果，再归档全线并恢复 active 上限。
```
