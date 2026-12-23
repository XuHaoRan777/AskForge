# 管理端基础视觉与问卷列表 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：归档提交与推送
- 阻塞：无
- 下一步：归档提交与推送完成。

本单元修改 client 共享样式、路由外壳、宣传页、认证弹窗、问卷列表及测试；演示数据与截图工具放在 `packages/client`。不新增服务端依赖、API 或共享契约。浏览器与开发服务按项目既有启动方式运行，完成验收后停止。

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | 共享视觉变量、Ant Design 主题与工作区外壳 | `done` | AC-02 |
| T02 | 宣传页、登录注册弹窗和安全回跳 | `done` | AC-01、AC-04 |
| T03 | 问卷列表与状态/操作覆盖 | `done` | AC-03、AC-07 |
| T04 | DESIGN.md 与可重复视觉截图工具 | `done` | AC-05、AC-06、AC-08 |
| T05 | 最终代码审查 | `done` | 全部 AC；全量机器门仅在本任务运行一次 |

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| T01 | passed | `pnpm --filter @lowcode/client visual:screenshots` | `docs/work/LC-017-client-foundation-and-questionnaires/evidence/screenshots/` | AC-02：5 个指定视口均生成工作区截图；桌面固定侧栏与顶栏，窄屏用抽屉导航，表格保留自身横向滚动。 |
| T02 | passed | `pnpm --filter @lowcode/client exec vitest run src/hooks/useStoreAuth.test.tsx` | `packages/client/src/hooks/useStoreAuth.test.tsx` | AC-01：3/3 通过；从受保护深链经 Home 拦截、登录状态更新后返回深链，外部和未允许路径回退列表。AC-04：宣传页与登录/注册状态及方向 01 对照图已截图。 |
| T03 | passed | `pnpm --filter @lowcode/client visual:screenshots` | `docs/work/LC-017-client-foundation-and-questionnaires/evidence/screenshots/questionnaires-typical-1440.png` | AC-03、AC-07：12 份问卷覆盖五种状态；新建、重命名、收集时间、删除确认、复制并编辑及更多菜单均生成渲染截图。现有 15 个测试文件及断言保留，未改旧定位器；新增深链测试文件 1 个。 |
| T04 | passed | `pnpm --filter @lowcode/client visual:screenshots` | `packages/client/DESIGN.md` | AC-05：规范按模板完成，变量与 antd 主题映射已落地；AC-06：脚本按访客/登录态生成 12 份典型数据、空/多/超长/加载/失败与操作截图，支持 5 个视口；AC-08：93 张渲染截图含 3 张与方向 01 并排图。visual-check 5/5 视口均无溢出、截字、重叠、字重、字体、触控目标或越色告警。进程清理修复后重跑成功，4177 端口已释放。 |
| T05 | failed | `pnpm --filter @lowcode/client test` | `packages/client` 测试终端输出与 `.visual/client/decisions.md`「测试」 | 109 项中 101 通过、8 失败；其中 6 项在基线 `8de147a` 已失败，包含统计页规则排序、AI 草稿、发布分支和发布生命周期测试；另 2 项为全量运行超时，单独运行均通过。LC-017 未引入新的失败。 |
| T05 | passed | `python scripts/gate.py client-lint` | `.git/workflow/gate.json` | 本次回修 lint 通过。 |
| T05 | failed | `pnpm --filter @lowcode/client test` | `packages/client` 测试终端输出 | 回修后复跑 109 项为 101 通过、8 失败；6 项与 decisions.md「测试」及上述 8de147a 基线失败一致，另 2 项为组合选项筛选与 EditorLifecycleTabs 全量运行超时。未修改这些断言或行为。 |
| T05 | passed | `node scripts/visual-screenshots.mjs --widths 390,767,1024 --height 900 --only questionnaires`; `node scripts/visual-screenshots.mjs --widths 1440,1024,769,767,390 --height 900 --only landing`; `node scripts/visual-screenshots.mjs --widths 1440 --height 900 --only login,register`; `node scripts/visual-screenshots.mjs --widths 1440 --height 900 --only workspace` | `docs/work/LC-017-client-foundation-and-questionnaires/evidence/screenshots/` | 回修后截图重出；典型问卷数据共 12 份、五种收集状态。登录、注册、列表及外壳截图已打开核验；脚本按筛选名拆分逗号/空格，分别保留四个筛选的 visual-check JSON。landing 五档 visual-check 全数组为空；列表 390/767/1024 以及工作区 1440 的字体、触控、滚动、截字、重叠检查通过，尚有一个组件内 SPAN 默认黑色背景 `#000000` 超出 palette，需人工验收确认。 |
| T05 | passed | `python scripts/gate.py` | `.git/workflow/gate.json` | 最终回修状态全量机器门 8/8 通过，HEAD `d1f279b`，代码指纹 `19c36cec870c14bb`。后续只改归档文档，代码门记录有效。 |
| A | passed | `用户确认：没问题，归档提交推送` | `docs/work/LC-017-client-foundation-and-questionnaires/plan.md` | 用户确认全单通过，按方式 A 验收完成。 |
| T05 | passed | `独立 Subagent 复核；python C:/Users/29019/.agents/skills/oil-ui-pro/scripts/check_design_md.py packages/client/DESIGN.md；python scripts/validate_docs.py；git diff --check` | `docs/work/LC-017-client-foundation-and-questionnaires/plan.md` | 最终代码审查及进程清理修复复核均由独立 Subagent 完成；所有 finding 均关闭。DESIGN 路径、CSS 变量、篇幅和来源标记检查通过；文档校验和差异空白检查通过。 |

## 交接

- 和讨论时不一样的：无产品范围偏差；实现中补修了受保护深链登录后的 Home 路由竞争跳转，回跳仍只接受规格列明的站内路径。
- 需要你测的：请查看宣传页、登录/注册弹窗、问卷列表各状态与操作的渲染截图，并在浏览器实测真实登录、问卷操作和指定视口导航；截图使用本地拦截 API 与演示数据，不会写入后端数据。

## 回修

| 日期 | 用户原话 | 状态 | 改动或去向 | 提交 |
| --- | --- | --- | --- | --- |
| 2026-12-02 | R13：390、767 两档的问卷列表只露出「问卷名称」一列，状态和操作都被挤到横向滚动区外面，页面上看不出来还能往右滑（`questionnaires-typical-390.png`；`questionnaires.tsx:130` 的 `scroll={{ x: 1100 }}`）。改成：窄于 1024 时每份问卷一张卡，名称、状态、主操作、「更多」都在一屏宽内，不用横向滚动；1024 及以上仍是表格。visual-check 只查页面级溢出，查不出这一类，要看截图。 | 做了 | 1024 以下改为问卷卡片，卡片保留名称、状态、创建/修改时间、状态相关操作和更多菜单；1024 及以上使用原表格。截图脚本命令 `pnpm --filter @lowcode/client visual:screenshots -- --widths 390,767,1024 --only questionnaires` 生成六种列表状态/操作图，三档均无页面横向溢出；截图见 `evidence/screenshots/questionnaires-typical-390.png`、`questionnaires-typical-767.png`、`questionnaires-typical-1024.png`。 | `05603b3` |
| 2026-12-02 | R14：宣传页 1440 首屏上方空了约 280px，首屏和下面三段之间又空了约 330px（`landing-first-1440.png`）。改成：1440×900 的第一屏里看得到标题、主操作和题卡样本，三段紧接在首屏后面，不靠固定的 100vh 把首屏撑高。 | 做了 | 宣传页主视觉改为有界响应式高度，首屏以下能力区顶部间距收紧。重出 1440、1024、769、767、390 的 landing-first viewport 截图，1440 截图高度 900，所有视觉检查数组为空。截图见 `evidence/screenshots/landing-first-1440.png` 与同目录其他四档。 | `61dc87a` |
| 2026-12-02 | R15：三段现在各是一张两行字的小卡，读起来像占位。每段配一块认得出是这个产品界面的局部（编辑器的一块、发布链接和二维码、统计图），代码画或用真实截图都行，不编造指标。版式执行器定。 | 做了 | 执行器定：三块局部依次呈现编辑画布与题目设置、发布链接和 QR 图样、无数值的题目统计柱形图；未添加虚构统计数字。为 769px 将三段切为单列以保持各界面局部可读。五档重新渲染截图与 visual-check 完成，无告警。 | `0554e54` |
| 2026-12-02 | R16：访客页上「编辑问卷 →」「查看发布链接 →」「提交明细 →」和「收集中的问卷 · 查看统计 →」看着能点，其实点不了。要么去掉箭头和链接色，要么点了打开登录弹窗。 | 做了 | 展示文案与结构保留，收集状态样本的「查看统计」去掉箭头并改为中性色；发布链接样例中的「复制链接」也改为中性色，避免暗示可交互。 | `93bcb12` |
| 2026-12-02 | R17：题卡的勾挤在字后面（「非常满意✓」），方向稿上是右对齐的图标。 | 做了 | 选中答案行使用 flex 布局，勾号推至卡片右侧并保持垂直居中；未改变答案文字。 | `4e727ec` |
| 2026-12-02 | R18：工作区右上角显示「个人资料」，不是用户名。`UserMenu.tsx:25` 在 `authStore.details` 为空时回退成这四个字；截图脚本 `scripts/visual-screenshots.mjs:69` 明明返回了「林知夏」，说明拦截的数据没进 authStore，或者登录后没去取资料。先查清是脚本的问题还是真实登录也这样，真实登录也这样就修。回退文字不要和侧栏菜单同名。 | 做了 | 真实流程还存在资料被读成 `undefined` 的问题：`requestApi` 已返回响应体，`getProfile` 又多读一层 `data`。现改为读取一次响应体；截图路由明确 stub 用户资料，工作区截图等待资料进入 DOM 后再保存。脚本筛选和截图状态等待已修正。加载期间的回退文案改为「用户」。 | 首轮 `1a9e976`；资料解包 `f4eea1b`；截图筛选及证据记录 `46718c5` |
| 2026-12-02 | R19：桌面侧栏有两条竖线，一条是菜单自己的右边框（只画到菜单底部），一条是侧栏的边框。去掉菜单那条。 | 做了 | 给桌面侧栏内联菜单增加更高优先级的右边框清零规则，保留侧栏自身右边框。 | `8032b43` |
| 2026-12-02 | R20：注册弹窗里同一件事说了三遍：「创建账号」小标题、「注册」大标题和说明，再加登录/注册切换和「创建账号」按钮。只留切换和按钮，标题保留一层。 | 做了 | 注册态只保留一级标题「注册」、登录/注册切换与「创建账号」按钮；去掉重复 eyebrow 和说明，登录态标题不变。 | `a704f8f` |
| 2026-12-02 | R21：桌面顶栏左侧的「问卷管理」和侧栏顶部的品牌重复了。顶栏左侧放当前位置或者空着，执行器定。 | 做了 | 执行器定：问卷页顶栏左侧显示当前位置「我的问卷」，与侧栏品牌「问卷管理」区分。1440 工作区外壳截图为 `evidence/screenshots/questionnaires-typical-1440.png`。 | `f43a0a2`；标题字体检查补修 `e07b5ed` |

## 决策与偏差

- `R01` 已按意见补三段创建、发布、统计展示，说明仅陈述现有能力，不编造指标。
- `R02` 未给产品名，按意见保留「问卷管理」品牌和顶栏文案。
- `R03` 登录弹窗由 Ant Design Modal 覆盖完整视口。
- `R04` 登录弹窗复用注册表单，包含用户名、密码、确认密码、图形验证码、创建账号与回登录切换。
- `R05` 问卷名称作为编辑入口并调用原答卷检查；更多菜单内保留「编辑」。
- `R06` 顶栏保留「问卷管理」，主标题与侧栏同为「我的问卷」。
- `R07` 未使用下标字符表示下拉，账户菜单由图标/组件绘制；本任务不改编辑器标题。
- `R08` 未执行，涉及欢迎/填写/结束页切换、组件工具条与答题线控件，均属于本次排除的编辑器。
- `R09` 未执行，必填字段移除属于编辑器范围；现有规则仍为所有输入题必填，依据 `.visual/client/decisions.md` R09 与 `docs/backlog.md`。
- `R10` 未执行，逐题式上一题/下一题控件属于编辑器范围，且与现有编辑画布行为无关。
- `R11` 未执行，编辑器工具条合并属于编辑器范围。
- `R12` 未执行，编辑器组件图标改造属于编辑器范围。
- D01-D05 的方向、入口、用户命名及安全站内回跳以 `.visual/client/decisions.md` 为准；D06 的 LC-016 废弃备份不读取、不复用。
