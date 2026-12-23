# 开发环境与验证入口

本文件只记录环境事实和命令。规则在 [`AGENTS.md`](../../AGENTS.md)，操作步骤在 [`../howto/`](../howto/README.md)。

## 环境

- 运行时与包管理器：Node.js 24.15+（当前本机与 Docker 基础镜像为 24.19.0）、pnpm 12.11.2；根目录/client/release/share 使用 TypeScript 5.9，server 使用 TypeScript 6.0。
- 应用与包：
  - `@lowcode/client` → `packages/client`：React 19.3.1、Vite 8、Tailwind CSS 4.3.3、Ant Design 6.6.6、MobX 6、React Router 7；富文本编辑器使用 `react-quill-new`
  - `@lowcode/server` → `packages/server`：NestJS 12.1.3、TypeORM、MySQL、Redis、JWT/Passport、Aliyun OSS；应用继续输出 CommonJS，由 Node.js 加载 Nest ESM 包
  - `@lowcode/share` → `packages/share`：共享类型、工具、低代码展示组件；`unbuild` 输出 ESM/CJS/.d.ts
  - `@lowcode/release` → `packages/release`：Next.js 16.4.6 App Router、React 19.3.1、Tailwind CSS 4.3.3、Ant Design 6.6.6，渲染已发布页面
- `packageManager` 与 `engines` 固定 pnpm 12.11.2；只维护根目录 `pnpm-lock.yaml`，Docker 安装使用 `--frozen-lockfile`。pnpm 构建脚本只允许 `esbuild`、`@parcel/watcher`、`unrs-resolver`；新版本等待期的例外固定到本次明确要求的 React/Next 版本（含 Next 原生平台包）。
- client 使用 Tailwind Vite 插件，release 使用 Tailwind PostCSS 插件；两端显式扫描 share 源码生成样式。client 与 release 使用 Ant Design 6.6.6，React 19 兼容由当前 Ant Design 主版本提供。Tailwind 4 的浏览器基线为 Safari 16.4+、Chrome 111+、Firefox 128+。
- 本地数据库 / 缓存 / 端口：
  - 管理端 Vite：`VITE_PROT`（拼写如此）；启动开发服务器不自动打开浏览器
  - 后端：本地开发 `SERVER_PORT` 从 `packages/server/.env.development` 加载，全局前缀 `/api`；容器内固定 3000
  - 发布端：根脚本 `pnpm dev release` 使用端口 `3006`
  - Docker 部署：三个镜像 `lowcode-api`、`lowcode-web`、`lowcode-release`，Dockerfile 在各自的 `packages/<端>/`。不映射宿主机端口：服务器上的共享边缘代理 `edge-caddy` 经 `uc-docker-net-shared` 把三个域名都转给 `lowcode-web`，它按 Host 分流；打包与部署步骤见 [`deploy/deploy.md`](../../deploy/deploy.md)
- 部署验证环境：本仓库不记录服务器地址与凭据；是否含真实数据以实际部署为准。

- 常驻进程起停脚本：尚无统一支持 `start|stop|status`、PID 与日志登记的脚本；现有 pnpm 入口只负责启动，不能代替并行组所需的进程管理。
- 测试槽位：尚未配置独立的槽位库、存储目录与端口规则；开并行组前须在准备阶段落实，不能直接复用开发库或开发端口。
- 新工作树的忽略文件：尚未配置自动复制机制；需要时由用户放入本地配置，Agent 不读取或复制 `.env*` 内容。

根目录开发启动：`pnpm dev client`、`pnpm dev server`、`pnpm dev release`，由 `scripts/dev.mjs` 分发到各包既有开发脚本。其他快捷入口：`pnpm run "run client"`、`pnpm run "run server"`、`pnpm run "run release"`、`pnpm run "build share"`、`pnpm run "build client"`、`pnpm run "build server"`、`pnpm run "build release"`、`pnpm run "start server"`、`pnpm run "start release"`。包名是 `@lowcode/<目录>`；根脚本中目录名与包名两种 `--filter` 写法 pnpm 都能匹配。

## 配置

部署配置只有一份模板 `deploy/.env.example`，已在 `scripts/workflow.conf` 登记 `env-group`；`--env-keys` 检查同目录的 `deploy/.env`。各包 `.env.production` 与 `.env.development` 均已取消 Git 跟踪（本地文件保留），没有独立开发配置模板；本地开发配置不在 `--env-keys` 覆盖范围内。

| 子项目 | 模板 | 本地文件与加载者（路径相对谁） | 服务器 | CI |
| --- | --- | --- | --- | --- |
| client | `deploy/.env.example`（仅部署） | `packages/client/.env.development`；Vite 按 mode 加载，`loadEnv` 相对包工作目录 | 构建时由 `deploy/deploy.ps1` 从 `deploy/.env` 传入 `VITE_LOWCODE_PREVIEW_URL`，接口地址固定 `/api` | 未登记独立配置注入约定 |
| server | `deploy/.env.example` | `packages/server/.env.development`；`node --env-file` 加载 | Compose 以 `env_file: .env` 在运行时注入，`SERVER_PORT` 固定 3000 | 未登记独立配置注入约定 |
| release | `deploy/.env.example`（仅部署） | `packages/release/.env.development`；Next.js 相对包目录加载 | 构建时传入 `NEXT_PUBLIC_API_BASE_SERVICE_URL`；运行时 `RELEASE_INTERNAL_API_BASE_URL` 由 Compose 设置 | 未登记独立配置注入约定 |

接入契约时，键名和每个键的属性只在所属 `.env.example` 维护，本节只记哪一层、谁加载，不复制键表。值由用户填写；键只经某条 AC 点名才新增（AGENTS.md 第 8 节）。

- 属性注释：每个键上方一行 `# 凭据：是|否；缺失：启动失败|用默认值|功能关闭；<一句说明>`（校验器 `env-attr`）。
- 新增、改名或删除键，同一次改动同步所属模板（带属性注释）、消费层引用、点名它的 AC（`env-dead-key`、`env-missing-key`）。
- 同一键经不同解析器读取时，引号、空格、`#` 的处理可能不同；带这类字符的值在各层都验证。
- 接入后用 `python scripts/validate_docs.py --env-keys` 检查本地缺键，只输出键名。JS/TS 引用只能证明读到该键，不据此判断是否必填；校验通过不代替启动验证。

## 验证命令

| 范围 | 命令 |
| --- | --- |
| 文档 | `python scripts/validate_docs.py`；归档前 `--archive-gate`；改校验器、钩子或 `scripts/workflow.conf` 后 `python -m unittest discover -s scripts/tests -t .` |
| 共享包 | `pnpm --filter @lowcode/share build` |
| 管理端 | `pnpm --filter @lowcode/client lint`；`pnpm --filter @lowcode/client build`（`tsc && vite build`） |
| 后端 | `pnpm --filter @lowcode/server build`；`pnpm --filter @lowcode/server test`（Jest 30，脚本启用 `--experimental-vm-modules` 以加载 Nest 12 ESM） |
| 后端迁移 | 在数据库客户端按版本顺序手动执行 `packages/server/src/migrations/*.sql`，执行前选中项目数据库；具体检查与撤销语句见对应 SQL 文件。 |
| 发布端 | `pnpm --filter @lowcode/release build`；`pnpm --filter @lowcode/release typecheck`；Next 16 已移除 `next lint`，不再提供旧 lint 脚本 |
| 机器门 | `python scripts/gate.py [名字…]`；`--status` 只看当前代码上的记录；命令登记在 `scripts/workflow.conf`，执行顺序先 share 后依赖包 |
| 全量 | `python scripts/gate.py`；包含文档、工作流测试、share 构建、client lint/build、server build/test、release build |

工作流改动跑 `python scripts/gate.py docs workflow-tests`；管理端跑 `client-lint client-build`；后端跑 `server-build server-test`；发布端跑 `release-build`；改了 share 先跑 `share-build` 再验证依赖包。表中的直接命令说明各门具体检查什么，任务证据统一使用机器门入口。门的日志与结果由脚本放在 Git 目录的 `workflow/` 下，不入库；代码未提交时照跑但结果标 `dirty`，不能用于归档。仅文档或 `workflow.conf` 的提交不会改变代码指纹，门命令变化仍会使旧记录失效。

## 工作流提交钩子

工作流来源：`F:/project/workflow/template`，最近同步 `2026-11-12`；跨单元 AC 引用检查仍从 `2026-11-07` 起批准或尚未批准的单元生效，不因同步重置历史边界。

本次同步通用内核、开单元步骤与模板、机器门记录、提交归属钩子及配套校验与测试；项目授权和包约束集中到内核第 14 节。部署、共享包操作和既有接力入口保留，不改业务代码或既有单元状态。

模板提供 `scripts/hooks/prepare-commit-msg` 与 `commit-msg`；本机 `core.hooksPath` 已为 `scripts/hooks`，本次未修改 Git 配置。新克隆先检查现有钩子，确认无冲突后执行 `git config --local core.hooksPath scripts/hooks`；文档校验会检查是否安装。只有一个 `in_progress/active` 单元且提交信息未标归属时，前者自动补 `Unit: <单元号>`；后者要求代码提交带存在的单元号、`Mode: fix` 或单独一行 `Unit: none`，并检查修正提交是否暂存 `docs/testlog.md`、硬线路径是否附有 `硬线：<改动说明>` 行。提交授权见 [`AGENTS.md`](../../AGENTS.md) 第 14 节。

### 迁移边界

新归属钩子不追溯此前提交。同步前已交付但尚未归档的 LC-003，归档时仍从该单元目录首次提交起核对代码提交归属，补记遗漏的回修；其旧测试证据也不能替代新机器门记录。全量机器门须在代码提交后重跑，不能借本次同步宣称已归档。

## 已知偏差

- 根脚本 `pnpm run "build client"` 调用 `build:prod`，只做 Vite production build，不含 `tsc`。
- client 的 ESLint 使用 flat config，要求零警告；LC-004 预检修复了既有 18 个错误、11 个警告。生产构建与类型检查不代替 lint。
- client 生产包仍有超过 500 kB 的 chunk 警告，尚未做按路由/图表/导出功能的拆包。
- 后端 `packages/server/config.ts` 从环境变量读取数据库、Redis、OSS、JWT 与监听端口配置；不要在文档或代码里复制具体值。
- TypeORM `synchronize: false`；数据库变更通过版本化 SQL 手动执行，应用启动不自动迁移。
- Docker Compose 使用 `deploy/docker-compose.yml`，无旧 `version` 字段；容器内后端端口由 Compose 固定为 `3000`，本地开发端口由开发环境的 `SERVER_PORT` 配置，详见 [部署说明](../../deploy/deploy.md)。
