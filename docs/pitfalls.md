# lowcode 已知陷阱

只记录已经由代码、测试或实际故障确认且仍可能影响后续工作的经验，每条可核对。动手前按触发条件 grep 本页（[`AGENTS.md`](../AGENTS.md) 第 1 节），不通读；工作单元收尾时把最终审查发现的可复现陷阱追加到此处（[`howto/archive.md`](howto/archive.md)）。

改工作流规则的准入也是本页：没有对应失败条目的机制不加。

## 检索方式

按 `触发场景` 分组，不按时间排列——让"我正要做 X"能在读全文之前定位到相关条目。组名取自项目实际动作类型（构建与产物、依赖与包管理、认证与会话、数据库与迁移、渲染与样式……）；一组超过 8 条再分，只有一条时放 `其他`。一条陷阱属于多个场景时放最可能被查到的那组，另一组留一行链接。

## 记录格式

```markdown
### <短标题>

- 触发条件：什么动作或组合会碰到；写具体版本号
- 现象：可观察到的错误信息或行为
- 根因：已确认的机制，不是猜测
- 规避方式：已验证的做法，以及明确禁止的做法
- 验证方式：怎么确认已规避
- 失效条件：什么变化会让本条不再适用
- 首次记录：`LC-NNN`
```

`触发条件` 决定能不能被检索到，写不具体等于没记录。`失效条件` 决定什么时候该标过时——没有它，本页会随依赖升级慢慢变成误导；写一个能观察到的变化（版本号、工具能力、协作方式），不写“无”：工作流规则的失效条件写“无”，规则就永远退不出内核。条目过时后标注失效原因并保留，不删除。

## 陷阱清单

### 构建与产物

#### 修改 `@lowcode/share` 后不重建

- 触发条件：改 `packages/share` 的类型、工具或展示组件，然后直接改/跑 `client`、`server`、`release`。
- 现象：依赖包仍使用 `packages/share/dist` 里的旧 `.d.ts` / CJS / ESM，类型对不上或运行时组件未更新。
- 根因：`@lowcode/share` 以 `unbuild` 产物为接口，workspace 不走源码实时编译；包内没有 `dev` 脚本。
- 规避方式：按 [`howto/share-build.md`](howto/share-build.md) 先 `pnpm build:share`。不要跑 `pnpm run:share`。
- 验证方式：`packages/share/dist` 的修改时间晚于源码；依赖包构建或类型检查通过。
- 失效条件：share 改为被依赖包直接消费源码，或补了可监视的 `dev` 构建。
- 首次记录：迁移前 `docs/pitfalls.md`；旧文误写包名为 `@libs/shared`。

#### 根脚本 `pnpm run:share` 无效

- 触发条件：按根 `package.json` 运行 `pnpm run:share`。
- 现象：`@lowcode/share` 没有 `dev` 脚本，命令失败。
- 根因：根脚本转发 `pnpm --filter share run dev`，share 只定义了 `build`。
- 规避方式：只使用 `pnpm build:share`。
- 验证方式：`packages/share/package.json` 的 `scripts` 只有 `build`。
- 失效条件：share 补了可用的 `dev` 脚本。
- 首次记录：原 `AGENTS.md` 运行约定。

### 配置与环境

#### 管理端端口变量叫 `VITE_PROT`

- 触发条件：新增或修改 Vite 端口配置时写成 `VITE_PORT`，或只改环境文件不改 `vite.config.ts`。
- 现象：dev server 端口不是预期值，或读到 `undefined`。
- 根因：`packages/client/vite.config.ts` 读取的是 `env.VITE_PROT`。
- 规避方式：继续用 `VITE_PROT`；若要改名，必须同时改 `vite.config.ts` 和本地环境文件。
- 验证方式：`rg VITE_PROT packages/client`。
- 失效条件：变量已统一为 `VITE_PORT` 且配置与环境文件同步。
- 首次记录：原 `docs/specs/frontend.md`。

### 数据库与迁移

#### 低代码实体文件名是 `eneity`

- 触发条件：给 TypeORM 加按文件名 glob 的实体扫描，或按 `*.entity.ts` 生成迁移。
- 现象：`Page` / `Component` / `ComponentData` 未被加载，运行期缺表或迁移漏实体。
- 根因：文件是 `packages/server/src/low-code/entities/low-code.eneity.ts`；当前靠 `TypeOrmModule.forFeature([Page, Component, ComponentData])` 显式注册，所以功能仍可用。
- 规避方式：改扫描规则前先改文件名，或继续显式注册这三个实体。
- 验证方式：模块 `forFeature` 仍包含三个实体，或文件已改名为 `*.entity.ts` 且扫描能找到。
- 失效条件：文件已更正且扫描/迁移配置同步。
- 首次记录：原 `docs/specs/backend.md`。

### 工作流与提交

#### 内核规则持续累积，没有体积门禁

- 触发条件：每个会话都要读取完整 `AGENTS.md`，而新规则和只在审查、归档或收尾时执行的步骤持续写进内核。
- 现象：2026-10-14 的本项目内核已有 8301 字；上游对账确认字数上限缺失会让按时执行的流程长期占据每个会话的上下文。
- 根因：校验器此前不检查内核长度，也没有限制上限只能下调。
- 规避方式：由 `scripts/workflow.conf` 保留现有字数上限；超限先删减或压缩内核，把按时机执行的步骤移入 `docs/howto/`，Agent 不自行上调阈值。
- 验证方式：`python scripts/validate_docs.py` 不报 `kernel-size`。
- 失效条件：运行时能按需加载内核分节，不再每个会话读完整文件。
- 首次记录：本项目 2026-10-14；规则化 2026-10-24。

#### 提交钩子只按提交信息自报模式，漏掉硬线路径

- 触发条件：修正提交把 `Mode: fix` 写在标题末尾，或提交修改迁移、实体、认证和资源归属代码。
- 现象：旧钩子只匹配整行 `Mode: fix`，而项目规则要求标记写在提交信息末尾；旧钩子也不检查暂存文件路径。上游审计实际发现标题中的修正标记和未登记提交，证明仅依赖人工自报会漏检。
- 根因：钩子检查提交者写了什么，没有检查提交实际改动了什么。
- 规避方式：新钩子在提交信息任意位置识别 `Mode: fix`，并按 `scripts/workflow.conf` 的硬线路径要求提交说明；启用前检查现有 `core.hooksPath` 和钩子，避免覆盖项目现有配置。
- 验证方式：`python -m unittest discover -s scripts/tests -t .`；`test_commit_msg_hook.py` 用临时 Git 仓库覆盖标题标记、硬线路径、删除和改名路径。
- 失效条件：CI 已按文件路径执行相同检查，且本地钩子只保留提示用途。
- 首次记录：上游工作流 2026-10-21 对账；本项目钩子差异确认于 2026-10-24。

### 其他

#### 未分层的全局排版覆盖 Tailwind 工具类

- 触发条件：管理端页面使用 `h2`、`h3` 或 `ul`，仅通过 Tailwind 工具类调整字号或列表间距。
- 现象：标题仍采用全局的大字号，列表保留全局缩进和内边距。
- 根因：`packages/client/src/assets/base.css` 在级联层外定义了 `h2`、`h3` 字号和 `ul` 间距；普通未分层规则优先于 Tailwind 层内工具类。
- 规避方式：统计页使用未分层的局部选择器 `.statistics-page h2` 和 `.statistics-option-summary` 明确设置排版；不要仅靠增加层内工具类覆盖这些全局规则。
- 验证方式：核对全局规则所处级联层与局部选择器；浏览器计算样式应显示统计页标题 16px、选项列表无全局缩进。
- 失效条件：全局排版规则被移入合适的级联层或限制在富文本容器内。
- 首次记录：2026-11-10 统计页修正。
