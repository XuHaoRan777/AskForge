# 后端

代码（归档时再生成）：`packages/server`。入口 `src/main.ts`，模块 `src/app.module.ts`，配置 `config.ts`。

## 启动与全局行为

启动顺序：创建 `AppModule` → 启用全局响应压缩 → `enableCors()` → 全局 `ResponseIntercept`、`AbnormalFilter`、`ValidationPipe` → 前缀 `api` → 监听 `SERVER_PORT`。响应压缩由 `compression` 中间件全局处理；请求声明支持 gzip 时，对可压缩响应协商压缩编码，接口响应结构不变。`start`、`start:dev`、`start:debug` 从 `packages/server/.env.development` 加载环境变量；`start:prod` 从 `packages/server/.env.production` 加载。三端 Docker 部署的 compose 与说明在 `deploy/`，Dockerfile 在各端目录；Compose 按键把同目录部署配置注入后端，容器内直接执行编译产物且固定监听 3000，不映射宿主机端口。服务器共享边缘代理把管理端、发布端、后端三个域名都转给 `lowcode-web`，由它按 Host 分流；后端只在项目内网和共享网络上，接共享网络是为访问已有的 MySQL、Redis 容器。镜像构建排除本地环境文件。部署拓扑与操作见 [部署说明](../../deploy/deploy.md)。数据库、Redis、OSS、JWT 与监听端口均由环境变量提供，启动时必需项缺失或端口无效会明确报错。

成功响应统一为 `{ code: 0, data }`。业务若返回 `{ msg, data }`，会被包进 `data`；部分前端会读 `response.data.msg`。

异常响应统一为 `{ code: -1, data: null, msg }`。`AbnormalFilter` 只捕获 `HttpException`。`ValidationPipe` 未开 `transform` / `whitelist`。

需要登录的接口使用 `AuthGuard('jwt')`。当前用户通过 `@getUserMess()`；另有 `@GetUserIp()`、`@GetUserAgent()`。JWT 从 `Authorization: Bearer <token>` 取出，按 payload `id` 查用户，返回去掉密码的用户信息。

## Redis 与 OSS

Redis 是全局动态模块，提供 `set` / `get` / `del` / `exists` / `ttl`。注册图形验证码按客户端 IP 与 User-Agent 生成标识，答案只存服务端；服务端写入后才返回图片，验证码 60 秒过期；通过 Redis 原子比对并消费，错误答案不消费，正确答案不能并发重放。注册不收手机号，新账号的 `phone` 留空；用户名在数据库有唯一索引，注册也拒绝与已有用户名或旧账号手机号冲突。密码登录兼容用户名及已有账号手机号；当两个账号共享同一登录标识时，以密码匹配唯一账号，若多个账号都匹配则拒绝登录。

资源上传：Multer 暂存 `__temps__` → 上传 OSS，路径 `/upload_files/<原文件名>-<timestamp>.<ext>` → 删临时文件 → 写 `resources` 表。删除时校验归属当前用户，再删 OSS 和库记录。

个人头像：`GET /api/user/profile` 只按 JWT subject 返回 `username` 和 `head_img`。`POST /api/user/profile/avatar` 同样只认 JWT，Multer 用内存存储并在 `2 × 1024 × 1024` 字节处截断，超限请求不落临时文件；服务端复核声明类型与文件头，只接受 JPG、PNG、WebP。通过后上传 OSS 根级 `avatar/<UUID>.<ext>`，对象名与文件名、用户无关，再只更新当前用户 `head_img`。头像不写 `resources`，不出现在问卷图片/视频资源列表；OSS 或持久化失败返回业务提示并保留原头像，持久化报错时先回查数据库，只有确认未关联才删除本次对象。

## 没有的

- 不在应用配置和文档中保存或复制数据库、Redis、JWT、OSS 凭据的实际值
- 非 `HttpException` 不走统一错误格式
- 低代码发布支持一账号多问卷；管理接口均按 JWT 当前用户和问卷归属授权，见 [`questionnaire-design.md`](questionnaire-design.md)
- AI 草稿生成只由后端读取 `OPENAI_BASE_URL`、`OPENAI_API_KEY`、`OPENAI_MODEL`；任一缺失时关闭该功能，其他问卷接口继续可用。一次草稿请求合并生成题目与可选结果规则；上游 502/503/504 或网络失败最多自动重试一次（总尝试不超过两次），请求总超时为 60 秒，客户端请求超时为 70 秒。日志记录固定阶段、状态、耗时和输入/输出字符数，不记录正文或凭据；鉴权、限流、超时、服务错误和无效内容均转换为固定业务提示，不回传上游原文或凭据。
- TypeORM `synchronize: false`，没有随实体自动改表；数据库结构变更通过版本化 SQL 手动执行

## 数据契约（归档时再生成）

模块：`UserModule`、`ResourcesModule`、`LowCodeModule`、`RedisModule`、`JwtModule`。AI 草稿服务与上游请求封装：`src/low-code/questionnaire-ai-draft.ts`、`questionnaire-ai-client.ts`。

| 实体 | 表 | 字段 |
| --- | --- | --- |
| `User` | 默认实体名 | `id`、`username`、`head_img`、`phone`、`password`、`open_id`、`email` |
| `Resource` | `resources` | `id`、`url`、`account_id`、`type`、`name` |
| `Page` | `page` | `id`、`account_id`、`page_name`、`components`（simple-array）、`tdk`、`desc`、`draft`、`theme`（JSON NULL）、`fill_mode`（varchar(4)，默认 all）、`result_config`（JSON NULL）、`branching`（JSON NULL）、`published`、`starts_at`、`ends_at`、`stopped`、`created_at`、`updated_at`（epoch 毫秒） |
| `Component` | `component` | `id`、`page_id`、`account_id`、`type`、`options`（simple-json） |
| `ComponentData` | `component_data` | `id`、`user`（新答卷为访客 UUID，历史值为旧哈希）、`page_id`、`props`（simple-json，`{ id, value }[]`） |

低代码实体文件：`src/low-code/entities/low-code.eneity.ts`（拼写如此），靠 `forFeature` 显式注册。

`page.theme` 是已发布主题快照列；草稿仍在原 `draft` JSON，发布事务写入主题，公开读取不使用 draft。新增列通过 `packages/server/src/migrations/2026-11-09-questionnaire-theme.sql` 前向迁移，旧行保持 NULL，支持重放；撤销删除列仅限尚未写入主题数据且获得明确授权时。主题内容与保存规则见 [问卷设计](questionnaire-design.md#编辑与草稿)。

`page.fill_mode` 是已发布填写模式快照，默认 `all`；通过 `packages/server/src/migrations/2026-11-09-questionnaire-fill-mode.sql` 前向迁移增加，支持重放且保留旧行。草稿模式仍在 `draft.fillMode`，只在发布事务中更新快照；保存/发布的模式校验见 [问卷设计](questionnaire-design.md#编辑与草稿)。撤销列仅限尚未写入逐题模式且获得明确授权时，应用启动不自动迁移。

`page.result_config` 是已发布结果规则快照，列由 `packages/server/src/migrations/2026-11-09-questionnaire-results.sql` 前向迁移加入，内容由 `packages/server/src/migrations/2026-11-16-questionnaire-rules.sql` 将旧分数区间换算为有序规则；迁移同时处理草稿和已发布配置，可安全重放，应用不自动执行。转换时会清除引用已删除题目或选项的旧分值。发布事务写入新结构，草稿仍在原 `draft` JSON；撤销数据转换只适用于尚未写入新结构且获得明确授权的情况，已清理的失效分值无法恢复。规则与公开行为见 [问卷设计](questionnaire-design.md#发布)。

`page.branching` 是已发布答题线配置快照，类型为 JSON NULL，由 `packages/server/src/migrations/2026-11-15-questionnaire-branching.sql` 前向迁移增加；支持重放，旧行保持 NULL，应用启动不自动迁移。未发布配置保存在 `draft.branching`；发布时将线 ID、题目所属线和选项跳转引用一并映射到发布组件身份。复制问卷时同样重新映射线 ID 及所有组件引用。服务端保存/发布校验分支配置，提交和统计按当前已发布快照独立重算路径。结构与行为见 [问卷设计](questionnaire-design.md#数据契约归档时再生成)。

`User.username` 的唯一索引由 `packages/server/src/migrations/1792022400000-add-unique-username-index.sql` 手动创建，应用启动不自动执行。先选中项目数据库并检查重复用户名；有重复时先人工处理账号，创建唯一索引失败不会自动修改账号数据。SQL 检查已有索引是否为同名单列唯一索引，可安全重复执行；同名但定义不符时不会当作成功，建索引会失败。文件附索引检查和单独执行的撤销语句。MySQL DDL 隐式提交，不能用事务回滚；索引成功创建前，不具备数据库层面的并发用户名唯一保障。

| 前缀 | 方法 | 鉴权 |
| --- | --- | --- |
| `/api/user/captcha` | POST | 否 |
| `/api/user/register` | POST | 否 |
| `/api/user/password_login` | POST | 否 |
| `/api/user/profile` | GET | JWT |
| `/api/user/profile/avatar` | POST | JWT |
| `/api/resources/upload` | POST | JWT |
| `/api/resources/delete` | DELETE | JWT |
| `/api/resources` | GET | JWT |
| `/api/low_code/questionnaires` 及其问卷管理子路径 | GET/POST/PUT/DELETE | JWT |
| `/api/low_code/questionnaires/:id/ai-draft` | POST | JWT |
| `/api/low_code/release` | GET | 否（按已发布问卷 id） |
| `/api/low_code/is_question_data_posted` | GET | 否 |
| `/api/low_code/question_data` | POST | 否 |
| `/api/low_code/submitted_question_component` | POST | JWT |
| `/api/low_code/submitted_question_data` | POST | JWT |
| `/api/low_code/submitted_component_data` | POST | JWT |

匿名提交状态查询 `GET /api/low_code/is_question_data_posted` 使用 `page_id` 与 `visitorId` 查询参数；访客 ID 缺失或 UUID v4 格式非法时返回未提交。匿名提交 `POST /api/low_code/question_data` 在请求体中读取 `visitorId`，严格校验 UUID v4 后将其作为 `component_data.user`；同一 ID 更新答卷，不同 ID 独立新增。既有哈希不迁移。两个端点不再根据 IP 与 User-Agent 计算访客标识。

共享请求/实体类型在 `@lowcode/share`。AI 草稿请求和合并响应字段见 [问卷设计](questionnaire-design.md#数据契约归档时再生成)；`POST /api/low_code/questionnaires/:id/ai-draft` 验证 JWT、问卷归属和无答卷编辑保护。模型结果规则使用本次候选的位置短编号，服务端校验后恢复题目及选项 ID；规则校验失败时保留有效题目。诊断日志记录状态、耗时、字符数和固定原因码，不记录提示词或生成正文。改 share 见 [`../howto/share-build.md`](../howto/share-build.md)。

## 修订记录

- `2026-12-03`：部署改为经共享边缘代理接入，不映射宿主机端口，三个域名由 `lowcode-web` 按 Host 分流；Dockerfile 移到各端目录。
- `2026-11-17`：LC-015 后端启用全局响应压缩；客户端声明支持 gzip 时压缩可压缩响应，不改变接口响应结构。
- `2026-11-17`：LC-014 的匿名答卷提交和状态查询使用访客 UUID；历史 `component_data.user` 哈希保留不迁移。
- `2026-11-17`：LC-013 合并 AI 题目与结果规则接口，统一使用一次请求的 60 秒总超时和脱敏诊断日志。
- `2026-11-16`：LC-012 增加旧结果区间到规则结构的前向数据迁移；保存、发布、复制及 AI 结果换算使用共享规则类型和校验。
- `2026-11-16`：LC-011 为 `page` 增加可空 JSON 分支快照，经前向迁移加入；发布、复制映射线及组件引用，服务端按已发布配置校验提交并计算统计到达人数。

- `2026-11-12`：AI 草稿增加受保护的结果生成阶段，每阶段超时调整为 60 秒并保留限次重试。

- `2026-11-10`：部署收敛到 `deploy/` 下三镜像和 Compose，后端运行配置由部署目录注入，复用外部数据库、缓存及网络，镜像不携带本地环境文件。
- `2026-11-10`：新增受 JWT 与问卷编辑保护的 AI 草稿生成接口；后端读取 OpenAI 兼容配置，校验模型输出并将上游故障转换为脱敏业务提示，对网关暂时错误与网络失败限次重试。

- `2026-11-09`：新增结果规则发布快照，保存与发布共同拒绝非法规则；公开读取与未发布规则编辑隔离。

- `2026-11-09`：公开问卷按独立发布模式呈现，草稿模式编辑不影响访问者；旧发布页保持整页模式，保存与发布拒绝非法模式。

- `2026-10-14`：移除微信登录和短信验证码流程；注册改为用户名、密码、确认密码、图形验证码，密码登录保留已有手机号账号兼容。
- `2026-10-15`：用户名加数据库唯一约束并拒绝占用旧手机号；图形验证码改为 Redis 原子消费；账号标识冲突时按密码唯一匹配，无法唯一匹配则拒绝登录。
- `2026-10-15`：用户名唯一索引改为带检查、确认和撤销说明的版本化 SQL，应用启动不自动执行；脚本检查同名索引定义并支持安全重放。
- `2026-10-15`：后端开发与生产启动分别加载环境变量文件，监听端口改由 `SERVER_PORT` 配置。
- `2026-10-16`：验证码图片在验证码答案成功写入 Redis 后返回；Docker Compose 在运行时注入后端生产环境变量，镜像构建上下文排除后端环境文件。
- `2026-10-18`：LC-001 增加按账号归属隔离的多问卷草稿、发布、时间/停止状态、复制、删除和统计接口；公开接口只投影已发布内容，答卷与问卷级联删除。
- `2026-10-19`：增加当前用户最小资料读取与头像上传接口；头像独立存 OSS `avatar/`，限制格式和 2 MB，按 JWT 归属更新且不进入问卷资源记录。
- `2026-10-19`：问卷管理投影增加创建时间和修改时间，`page` 表新增对应 epoch 毫秒字段。
