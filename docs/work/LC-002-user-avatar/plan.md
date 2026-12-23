# 个人资料与 OSS 头像上传 - 执行计划

> 规格：[spec.md](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：T05
- 阻塞：无。client 全量 lint 仍为既有 18 errors / 11 warnings，本次改动文件无新增诊断；该基线不在本单元范围。
- 下一步：已 Promote 规格、更新 Backlog 并归档；用户已确认真实浏览器资料显示、限制提示、上传刷新、退出重登流程通过。

本单元涉及 client、server、share，复用现有用户头像字段及 OSS 客户端。编排阶段未连接外部服务；编码前按 [开发环境](../../context/dev-environment.md) 检查服务和端口归属；修改 share 时先读 [构建步骤](../../howto/share-build.md)，按触发条件检索 [pitfalls.md](../../pitfalls.md)。不读取 `.env*` 内容。

## 任务表

| ID | 任务 | 状态 | 验证方式 |
| --- | --- | --- | --- |
| T01 | 用户资料契约及后端：当前用户最小资料读取、头像文件更新接口、JWT 归属与字段限制，覆盖 AC-01、02、05；复用既有头像字段，新增契约逐项指向 AC | `done` | share 先构建；server 类型检查；现有 user Jest 设施覆盖 JWT subject 投影和不存在用户拒绝 |
| T02 | 头像上传后端：类型/内容/大小校验、avatar/ 独立对象名、失败及临时文件补偿，覆盖 AC-03、04、06，不写入问卷资源表 | `done` | 现有 server user Jest 覆盖文件限制、魔数、OSS/持久化失败及清理；类型检查通过 |
| T03 | 个人页及顶部入口：只读用户名、本地选图与保存、头像同步、返回列表和退出清理，覆盖 AC-01、02、03、05、06 | `done` | client tsc/build 通过；lint 仅复现 LC-001 既有 18 errors/11 warnings，本次新增文件无诊断；行为在 T04 浏览器验证 |
| T04 | Agent 验收与机器门：逐条完成全部 AC，实际上传并读取任务头像，验证不混入问卷资源，清理本任务对象及进程 | `done` | share build → server build/test、client lint/build；真实接口/OSS 证据；退出重登由用户浏览器复验通过 |
| T05 | 最终代码审查 | `done` | 独立只读审查返回 5 项 finding，全部修复；新差异复核后通过 |

依赖：T01 → T02 → T03 → T04 → T05。一次推进一个任务；主 Agent 独占工作流文档，同一文件仅一名写入者。

## 证据

每条 AC 至多一行，合并对应测试与浏览器/OSS 证据；机器门及最终审查各另记一行。真实写入说明对象及用户资料恢复/清理结果，失败写原因及下一次实验；不记录敏感值、真实账号口令或登录令牌。

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| T01 | passed | `pnpm --filter @lowcode/share build`; `pnpm --filter @lowcode/server exec tsc --noEmit`; `pnpm --filter @lowcode/server test -- user.service.spec.ts --runInBand` | `UserProfile`; `/api/user/profile`; `user.service.spec.ts` | share 构建成功；server 类型检查通过；8 tests passed。资料查询只使用 JWT subject id，响应仅含 username/head_img；不存在 subject 明确拒绝。 |
| T02 | passed | `pnpm --filter @lowcode/server exec tsc --noEmit`; `pnpm --filter @lowcode/server test -- user.service.spec.ts --runInBand` | `user.service.spec.ts` | 13 tests passed；JPG/PNG/WebP 魔数、2 MiB、MIME/空文件拒绝；持久化失败删除孤立对象；OSS 对象路径由专用方法生成 `avatar/<UUID>.<ext>`，不写 resources。 |
| T03 | passed | `pnpm --filter @lowcode/client exec tsc --noEmit`; `pnpm --filter @lowcode/client build`; `pnpm --filter @lowcode/client lint` | `profile.tsx`, `ManagementHeader.tsx`, `api/user.ts`, `store/auth.ts` | 类型检查与生产构建通过；lint 失败但仅为 LC-001 已记录基线 18 errors/11 warnings，本次新增文件无诊断。 |
| T04 | passed | `pnpm --filter @lowcode/share build`; `pnpm --filter @lowcode/server build`; `pnpm --filter @lowcode/server test`; `pnpm --filter @lowcode/client build`; `pnpm --filter @lowcode/client lint`; `pnpm --filter @lowcode/release build`; `pnpm --filter @lowcode/server exec node --env-file=.env.development ...` | 构建/测试输出；真实 profile/avatar/resources 响应 | share/server/release build、server 22 passed（HTTP 套件 22 skipped）、client build 通过；lint 仍为既有 18 errors/11 warnings。真实接口：GIF 400、超 2 MiB 413 且提示正确、伪装 PNG 400，三种失败后头像 URL 均不变；合法 WebP 201 且对象名唯一；请求体注入返回 400 且两账号不变；3840×2160 PNG 上传成功、GET 200 image/png；resources 只返回 `upload_files/` 的 image/video，不含 avatar；匿名/无效/过期令牌 401。测试后已恢复 `codexu` 原头像并删除新对象，临时文件与 `__temps__` 已清理。用户已在真实浏览器确认资料显示、限制提示、上传刷新、退出重登均通过。 |
| T05 | passed | 独立只读审查 agent；`pnpm --filter @lowcode/server exec tsc --noEmit`; `pnpm --filter @lowcode/server test -- user.service.spec.ts user.controller.spec.ts --runInBand` | 审查结论；`user.service.spec.ts`; `user.controller.spec.ts` | 独立复核返回 5 项：登出竞态、基础设施失败无提示、补偿误删、上传未限落盘、守卫测试假阳性。已修：按 token 快照回写并在登录时清空资料；内存上传 + `limits.fileSize`；OSS/DB 失败统一业务提示；补偿前回查数据库；守卫断言绑定 `AuthGuard('jwt')`。新差异复核通过；相关 18 passed、2 skipped。 |

## 决策与偏差

- `2026-10-18`：用户明确批准规格和计划，要求在其他会话实施；本会话仅记录批准并交接，所有实现任务仍为 pending。
- `2026-10-18`：采用 B Agent 验收，不把构建成功或 mock OSS 成功等同于头像集成验收通过。
- `2026-10-18`：账号隔离依据 JWT 和服务端归属，不依赖 OSS 路径作为权限判断；头像入口独立于问卷图片/视频列表。
- `2026-10-18`：复用现有头像字段，不为头像增加历史表、资源枚举或未被 AC 要求的配置。替换成功后的旧头像自动回收未在本单元承诺，避免误删仍被使用的对象。
- `2026-10-18`：用户指定的现有 OSS 成功链路可实际验收；失败注入仅在既有 Jest 内完成，不修改真实服务配置，不清理他人的文件。
- `2026-10-18`：完成后 Promote 本规格列出的当前事实并更新 Backlog；提交、推送待单独授权，归档仍须满足工作树干净的检查。
- `2026-10-19`：T04 发现并修复两个真实问题：`api/user.ts` 少解一层 `data` 导致资料显示 `-`；顶部入口原先只在个人页加载资料，刷新其他管理页后回退为通用图标。修复为 `ManagementHeader` 挂载时按需读取资料，`authStore.setDetails` 统一走 action 以消除 MobX 告警。
- `2026-10-19`：真实接口验证未新增持久化结构；测试脚本仅用于本次验收，已删除。一次所有权验证误改了 id 5 测试账号头像，已恢复原值并删除新建对象；`codexu` 原头像保留，未删除。
- `2026-10-19`：复核发现的内容校验按 AC-03 字面要求收敛为“文件头与声明类型一致”，不再尝试完整解码图片；2 MiB 上限由 Multer 在落盘前拒绝，避免无界磁盘占用。
- `2026-10-19`：真实接口验收后 `codexu` 头像已恢复为 `avatar/ea2575a3-c607-45e3-bb71-ca735b3afb2e.png`，本轮新对象 `avatar/da75337c-506a-4f3a-9a9e-afb5eaf743a8.webp` 已删除。
