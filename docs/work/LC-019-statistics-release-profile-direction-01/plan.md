# 统计、发布结果与个人资料方向 01 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：无
- 阻塞：无
- 下一步：无，归档完成。

Preflight：仅改 `packages/client/src/pages/statisticsHome.tsx`、`release.tsx`、`profile.tsx`、`packages/client/scripts/visual-screenshots.mjs` 与对应页面测试；不改共享变量、共享组件、编辑器、预览与发布端。工作区导航沿用 LC-017；典型数据与要截状态按 spec AC-01～AC-03 生成。浏览器截图须核对登录态和路由，1440 为主视口，390 为窄视口；统计提交表格仅自身横向滚动。旧的 6 个客户端测试失败沿用 Backlog 登记，不作为本单元交付。

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | 统计页方向 01 与逐状态截图 | `done` | AC-01：1440/390 典型与特有状态截图、统计页相关测试、client-lint |
| T02 | 发布结果页方向 01 与逐状态截图 | `done` | AC-02：1440/390 典型状态截图、链接 href 与新标签测试、client-lint |
| T03 | 个人资料页方向 01 与逐状态截图 | `done` | AC-03：1440/390 头像、上传中与失败状态截图、资料页相关测试、client-lint |
| T04 | 视觉检查、一致性检查与盲评 | `done` | AC-04、AC-05、AC-06：保存 visual-check 结果、拼图与一致性结论、盲评意见和处理结果 |
| T05 | 最终代码审查 | `done` | 独立审查完整差异并复核 finding；全量机器门通过，AC-01～AC-06 全绿 |

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| T01 / AC-01 | `passed` | `pnpm --filter @lowcode/client visual:screenshots --only statistics --widths 1440,390 --height 900`；`pnpm --filter @lowcode/client exec vitest run src/pages/statisticsHome.test.tsx`；`python scripts/gate.py client-lint` | `docs/work/LC-019-statistics-release-profile-direction-01/evidence/screenshots/`；`docs/work/LC-019-statistics-release-profile-direction-01/evidence/baseline/`；`docs/work/LC-019-statistics-release-profile-direction-01/evidence/screenshots/visual-check-questionnaires-editor-preview-statistics-release-profile.json` | 1440/390 截图覆盖 120 份答卷、启用一条筛选、三个 Tab、筛选展开、8 条规则折叠/展开、无筛选导出中、无答卷。最新测试整文件 18/18 通过，client-lint 通过。390 提交表 `.ant-table-content` 自身横向滚动，页面无横向溢出；全部检查视口无裁切、重叠或滚动区外控件。盲评后将单一有效选项的饼图改为 100% 摘要，图表仅在选项超过 5 个时显示滚动条；重新截图复核。`fontNotLoaded` 是 WenKai 检查正则与 DESIGN 工作区 Source Sans 3 字体角色不符；`offPalette` 来自 AntD 控件/图标动态样式，未改共享主题。 |
| T02 / AC-02 | `passed` | `pnpm --filter @lowcode/client visual:screenshots --only release --widths 1440,390 --height 900`；`pnpm --filter @lowcode/client exec vitest run src/pages/release.test.tsx`；`python scripts/gate.py client-lint` | `docs/work/LC-019-statistics-release-profile-direction-01/evidence/screenshots/release-typical-1440.png`；`docs/work/LC-019-statistics-release-profile-direction-01/evidence/screenshots/release-typical-390.png`；`docs/work/LC-019-statistics-release-profile-direction-01/evidence/screenshots/visual-check-release.json` | 收集中的问卷管理端页展示内嵌预览、公开链接和二维码。截图脚本仅拦截内嵌预览请求并返回本地典型问卷 HTML，避免依赖未启动的发布端；没有点击外链。测试断言去掉预览 URL 末尾斜杠后拼接问卷 ID，且按钮 `target=_blank`。当前本地截图环境显示 Vite 开发预览地址；AC 要求从环境变量生成链接，发布构建由部署配置注入预览域名。本单元没有真实生产域名，未用虚构域名替换配置。1440/390 无横向溢出、裁切、重叠或 `hiddenInScroll`；字体检查与共享头像色值报告依赖设计约束/共享组件。 |
| T03 / AC-03 | `passed` | `pnpm --filter @lowcode/client visual:screenshots --only profile --widths 1440,390 --height 900`；`pnpm --filter @lowcode/client exec vitest run src/pages/profile.test.tsx`；`python scripts/gate.py client-lint` | `docs/work/LC-019-statistics-release-profile-direction-01/evidence/screenshots/profile-no-avatar-1440.png`；`profile-with-avatar-1440.png`；`profile-uploading-1440.png`；`profile-upload-error-1440.png`；390 同名状态截图；`docs/work/LC-019-statistics-release-profile-direction-01/evidence/screenshots/visual-check-profile.json` | 两档截图覆盖有头像、无头像、上传中、上传失败。头像上传中新增可见状态反馈；失败后保留页内错误提示并维持既有 toast。资料测试 3 项通过，包含返回列表及上传 pending/error。视觉检查无页面横向滚动、裁切、重叠或 `hiddenInScroll`；字体告警仍是 WenKai 检查器与工作区 Source Sans 3 角色冲突；唯一 `offPalette` 为未修改的公共顶栏 AntD 头像。 |
| T04 / AC-04～AC-06 | `passed` | `pnpm --filter @lowcode/client visual:screenshots --only questionnaires,editor,preview,statistics,release,profile --widths 1440,1024,390 --height 900`；`pnpm --filter @lowcode/client exec vitest run src/pages/statisticsHome.test.tsx`；`pnpm --filter @lowcode/client exec vitest run src/pages/release.test.tsx`；`pnpm --filter @lowcode/client exec vitest run src/pages/profile.test.tsx`；`python scripts/gate.py client-lint` | `docs/work/LC-019-statistics-release-profile-direction-01/evidence/screenshots/consistency-overview.png`；`consistency-overview-mobile.png`；`visual-check-questionnaires-editor-preview-statistics-release-profile.json`；盲评意见 `.visual/client/review.md` | 1440/1024/390 三页检查均无页面横向滚动、裁切、重叠、`hiddenInScroll`、标题字重和触控目标告警。统计 18/18、发布 1/1、个人资料 3/3 通过；窄屏统计提交表的内部横向滚动已用 DOM 几何确认在 `.statistics-submissions-table .ant-table-content` 内。拼图检查导航、标题层级、主操作、对象样式、间距和窄屏导航一致。两轮独立盲评：第一轮统计单选饼图和图例裁切已修复；公开地址本地开发域名取决于构建时 VITE_LOWCODE_PREVIEW_URL，第二轮接受该部署约束；第二轮指出的发布说明窄屏孤字已改为标题区纵排并复拍，未改原文案。其余字体项为 WenKai 检查器与工作区 Source Sans 3 角色不一致，offPalette 为共享 AntD 动态样式，按锁定范围保留。 |
| T05 / AC-01～AC-06 | `passed` | `python scripts/gate.py`（首次全量门）；独立 Subagent 按 `docs/howto/final-review.md` 审完整差异；finding 修复后 `pnpm --filter @lowcode/client visual:screenshots --only release --widths 1440,390 --height 900`、`pnpm --filter @lowcode/client exec vitest run src/pages/release.test.tsx`、`python scripts/gate.py client-lint`、`python scripts/gate.py`（代码变更后重跑） | `docs/work/LC-019-statistics-release-profile-direction-01/plan.md`；`docs/work/LC-019-statistics-release-profile-direction-01/evidence/screenshots/release-typical-1440.png`；`release-typical-390.png` | 独立审查八域结论：认证/授权、越权、并发幂等、数据解码、迁移回滚、敏感数据日志均不适用；未发现结构范围膨胀；截图脚本新增逻辑符合本单元证据需求。AC 逐项对照通过。唯一 finding 为发布页无依据静态显示“正在收集”，已删除状态及样式；审查者独立复核通过。两轮全量机器门均 8/8 通过，最终代码指纹 `048c88c422abf258`；finding 复核后未再改代码。审查为独立 Subagent。 |

## 交接

- 和讨论时不一样的：
- 需要你测的：

## 回修

| 日期 | 用户原话 | 状态 | 改动或去向 | 提交 |
| --- | --- | --- | --- | --- |

## 决策与偏差

- 方向采用已确认的方向 01；保持固定左侧导航、公共顶栏、头像菜单、品牌资产与现有业务行为。依据 `packages/client/DESIGN.md`、`.visual/client/decisions.md` D01、`.visual/client/page-map.md` 统计/发布结果/个人资料行。
- 统计页 390 的明细表允许内部横向滚动，页面不滚；筛选与导出必须在可见区域，依据本单元 AC-05 与 `F:/project/workflow/tool/visual.md`「端约束卡」浏览器端。
- 用户提供的典型数据与状态仅用于本地 API 拦截截图，不写服务端数据。



- T01 截图脚本首轮失败：Playwright 的文本定位同时匹配页面正文与筛选下拉中的「一般」；根因是误用不支持的 selector 定位选项。第二次仍找不到 option 角色，推断 AntD 下拉未暴露该角色。下一次实验等待可见下拉面板后，按面板内选项文本定位。


- T01 基线截图首轮已捕获 1440 统计页与三个 Tab；随后未等到导出 loading。当前根因未定，可能是 loading 短于等待器或导出没有触发。下一次实验清空条件后核验匹配数与按钮可用性，点击后立即截帧并记录 class。


- T01 点击导出后 1ms 读取仍无 loading class，导出按钮可用，状态没有稳定被捕获。下一次实验仅在截图脚本拦截到的本地 Excel 模块中加 600ms 延迟（生产源文件不改），等待真实 loading 状态后截图。


- T01 诊断截图首轮失败：Playwright page.evaluate 接收了多余位置参数。根因是把 JSON 缩进参数误传给浏览器求值函数。下一次实验先在 Node 侧接收结果，再 stringify 输出。


- T01 色彩诊断首轮未运行：浏览器内普通 JavaScript 求值函数误带 TypeScript 参数类型，Node 在加载截图脚本时语法失败。下一次实验移除类型注解后重新运行诊断。


- T01 统计测试首轮：statisticsHome.test.tsx 18 项中 16 通过，2 项默认 5s 超时；包括 Backlog 已登记的「超过五条规则」和未列出的「组合选项筛选同步作用于题目、结果和提交明细」。命令：pnpm --filter @lowcode/client exec vitest run src/pages/statisticsHome.test.tsx。下一次实验单独运行组合筛选用例，判断它是否受整文件耗时影响。


- T01 测试调查：组合筛选用例单独复跑默认 5s 通过；整文件串行复跑 17/18 通过，唯一失败是 Backlog 已登记的「超过五条规则」测试超时 5.291s。初次与 lint 并发时组合筛选也超时，独立复跑通过，归因于并发运行造成的时间预算竞争。该旧测试不修，按 spec 非目标登记；可视截图脚本仍单独验证并截取 8 条规则展开状态。


- T01 展开状态首轮失败：脚本等待的演示规则名「重点跟进（四）」实际不存在，真实最后一条为「待进一步了解」。下一次实验改用现有规则名并重出截图。

