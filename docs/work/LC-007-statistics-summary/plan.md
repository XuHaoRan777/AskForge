# 统计摘要与手动刷新 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：无
- 阻塞：无。
- 下一步：无。

Preflight：按代码确认路由参数和 questionnaires statistics 响应，不能照抄陈旧接口表；不新增时间数据结构。核对本机现有启动入口和账号可用性；所有聚合取证使用本任务问卷及答卷，任务 done 前清理。

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | 展示当前问卷摘要与可解释的选项口径 | `done` | AC-01、02：已知单选/多选/文本样本的独立计算与页面结果对照 |
| T02 | 点击刷新，保留选题并处理失败及切换竞态 | `done` | AC-03、04：请求次数、同批数据、失败保值、首次错误与旧响应隔离的仓库测试及独立页面验收 |
| T03 | 保持访问隔离、空态和窄屏可用 | `done` | AC-05：缺失/失效 token、他人/无效/不存在 ID 的仓库测试；空态、导出条件和桌面/窄屏证据 |
| T04 | 最终代码审查 | `done` | 受影响模块机器门通过；独立上下文按 docs/howto/final-review.md 审完整 diff 与证据 |

## 验证与接力

只复用现有 statistics 数据，不写迁移。交付任务由独立 Agent 对 AC 取证，失败场景使用仓库现有设施表达；本任务测试数据已清理。按归档流程同步规格、提交并推送。

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| T01 AC-01、02 | passed | 独立 Agent 页面核对问卷 163、164；`pnpm --filter @lowcode/client lint`、`pnpm --filter @lowcode/client build` | `packages/client/src/pages/statistics/summary.ts` | 163 两份答卷、三题：文本明细两条，单选 2 人 100%，多选 2 人 100% / 1 人 50%；164 空答卷显示 0、0%，重复选项的多选 select 显示 2 人 100% / 1 人 50%。163、164 按 ID、属主及题目和答卷数量核对后删除，page/component/component_data 均为 0。图表百分比分母冲突已修复；修复后 lint 通过。 |
| T02 AC-03、04 | passed | 独立 Agent 执行 `pnpm --filter @lowcode/client exec vitest run src/pages/statisticsHome.test.tsx --reporter=verbose --no-color`，并核对实际统计页 | `packages/client/src/pages/statisticsHome.test.tsx` | 7 个用例通过，覆盖首次请求、刷新防重、选题保留和回退、失败保值及重试、切换问卷时旧请求先后完成的成功和失败；`/statistics/165` 切换题目并刷新后，选题、摘要、明细和图表一致；无轮询。 |
| T03 AC-05 | passed | 独立 Agent 核对实际统计页并运行 `pnpm --filter @lowcode/client exec vitest run src/pages/statisticsHome.test.tsx --reporter=verbose --no-color`；`pnpm --filter @lowcode/server exec node --env-file=.env.development --experimental-vm-modules node_modules/jest/bin/jest.js low-code.controller.spec.ts low-code.integration.spec.ts --runInBand --testNamePattern='returns only the requested owner questionnaire statistics\|rejects anonymous, invalid and expired sessions for get /questionnaires/2147483647/statistics\|requires a JWT guard'` | `packages/server/src/low-code/low-code.integration.spec.ts` | 客户端 9 项通过，覆盖空题目、无答卷与导出条件；后端统计相关 3 项通过，覆盖无、无效、过期 token 及他人、无效和不存在 ID，测试创建的问卷及关联数据由 afterAll 清理并核对（其余 16 项不在筛选范围）。独立核对 1440×900 / 375×812 时页面无横向溢出、图表宽 546 / 303px，明细表格内部横向滚动；问卷 92、166 显示零摘要和空态，165 有答卷时导出可用。无答卷的导出禁用由组件测试验证。 |
| T04 | passed | `pnpm --filter @lowcode/share build`；`pnpm --filter @lowcode/client lint`、`pnpm --filter @lowcode/client build`；`pnpm --filter @lowcode/server build`、`pnpm --filter @lowcode/server test`；`pnpm --filter @lowcode/release build`；独立 Subagent 按 `docs/howto/final-review.md` 审查完整差异 | `docs/howto/final-review.md` | 机器门通过；后端普通测试 25 项通过、30 项按环境条件跳过，统计认证和归属的定向测试见 T03。独立 Subagent 检查七个失败域及 AC 证据，未发现可操作问题。管理端构建有既有大包体积提示。 |

## 回修

以下回修记录中提到的待用户确认项，用户随后反馈“效果可以了”和“我测试了，可以”。

| 日期 | 反馈 | 改动 | 提交 |
| --- | --- | --- | --- |
| 2026-11-09 | “中间重复显示标题导致观感不好；答卷白色背现在只有添加组件才能变高；右侧属性 tab 页面样式有问题，结果卡内表单排版有问题。” | 编辑画布隐藏主题自动标题，白色答卷纸面填满可用高度；右侧四个页签排成两行，结果配置统一小标题、分组、分值列与纵向试算表单。`pnpm --filter @lowcode/client lint`、`pnpm --filter @lowcode/client build`（含类型检查）及文档校验通过；构建仍有大包体积提醒。现有 `/editor/165` 空问卷 DOM 核对：自动标题隐藏，纸面高 880.8px、画布高 912.8px（保留上下各 16px 内边距），四个页签完整显示；结果卡标题 14px，标签在输入框上方，表单宽度和内容宽度均为 287px。仓库无对应客户端测试设施；有题目、分值和区间时的视觉效果待用户确认。 | 本次归档提交 |
| 2026-11-10 | “组件和答卷背景的外边距缩短一半。答卷外面的左右边框和阴影不需要，去掉。” | 编辑画布纸面内边距由 20px 减为 10px，移除主题外框 16px 背景包边及画布外壳的底色、圆角和阴影。`pnpm --filter @lowcode/client exec tsc --noEmit`、编辑页定向 ESLint、文档校验和 `git diff --check` 通过；仓库无对应客户端测试文件。现有 `/editor/165`（视频、卡片）DOM 核对：组件距纸边 10px，外框内边距 0px，画布与纸面均无边框和阴影，纸面仍填满可用高度。待用户目视确认。 | 本次归档提交 |
| 2026-11-10 | “默认图在线地址失效，有什么替代的么” → “那就使用你推荐的这个替换掉”（采纳共享包内置 SVG 及旧地址兼容） | 图片与轮播默认图改用内置 380×200 SVG，卡片封面用 600×200 SVG；共享展示层将这两个旧默认地址映射为内置图，支持已保存的草稿和发布内容。先完成 `pnpm --filter @lowcode/share build`，再完成管理端 lint、build（含类型检查）及发布端 build；文档校验和 `git diff --check` 通过。构建仍有既有 Browserslist 数据陈旧和大包体积提醒；仓库无对应客户端测试文件。只读核对 `/editor/165` 时画布暂无图片，实际显示效果待用户添加组件后确认。 | 本次归档提交 |
| 2026-11-10 | 归档对账确认：提交 `8f4b469` 的统一开发服务启动入口归属于 LC-007。 | 记录已提交的 `pnpm dev client|server|release` 统一分发入口；不改变该提交内容。 | `8f4b469` |
| 2026-11-10 | “浏览器有报错，优化这个 antd 问题：Static function can not consume context like dynamic theme. Please use 'App' component instead.” | 管理端入口接入 antd `App`；页面、组件和编辑操作改用 `App.useApp()` 消息实例，请求拦截器通过挂载绑定共用该实例；资源删除确认框改用上下文 `modal.confirm`。`pnpm --filter @lowcode/client exec tsc --noEmit` 与管理端 lint 通过，仓库无对应客户端测试文件。独立浏览器页 `/questionnaires` 打开重命名弹窗，清空名称触发“请输入问卷名称”消息，控制台 warning/error 为 0，未保存或变更问卷数据。 | 本次归档提交 |
| 2026-11-10 | “选项分值、结果区间、默认结果、答案试算需要有收起的效果，而且样式太简约了。组件属性、全局属性、品牌主题、结果卡，这 4 个 tab 的子内容如果过多，需要在其内部设置滚动。” | 结果卡四组默认收起、可独立展开，增加图标、状态摘要和分组样式；四个页签共用的内容区独立滚动，标题保持可见。`pnpm --filter @lowcode/client exec tsc --noEmit`、本次修改文件定向 ESLint 通过；仓库无对应客户端测试文件。独立浏览器页 `/editor/165` 核对四组展开和收起、已有分值及区间、试算预览；展开分值后内容区滚动 309.6px，页签标题位置不变，其余页签共用该滚动容器。视觉效果待用户确认，未保存或发布问卷。 | 本次归档提交 |
| 2026-11-10 | “发布结果页面右侧的二维码组件区域内二维码图片和下面的文字没有居中。” | 发布结果页右侧区域的二维码、说明和链接居中，保留链接换行与按钮宽度。`pnpm --filter @lowcode/client exec tsc --noEmit`、该页面定向 ESLint 通过；仓库无对应客户端测试文件。独立浏览器页 `/release/165` 核对二维码与容器中心均为 1492px，说明和链接居中，链接内容宽度未溢出；未重新发布问卷。用户确认“效果可以了”。 | 本次归档提交 |

## 决策与偏差

- 现有答卷没有提交时间，时间趋势、耗时和完成率均没有数据依据，本单元不展示。
- T02 原因：已批准计划要求用仓库测试验证刷新与旧请求竞态，而原有设施无法挂载页面或控制请求。
- `2026-11-10` 用户反馈“我测试了，可以”，同意补充持久客户端组件测试设施并将开发启动脚本改动独立提交。
- `2026-11-10` 用户确认本轮页面效果“可以”，并再次反馈“我测试了，可以”。
