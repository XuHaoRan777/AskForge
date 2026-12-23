# AI 生成可编辑草稿

> ID：`LC-008`
>
> 状态：`approved`

## 目标

创建者输入问卷需求后生成结构化候选草稿，预览并确认应用到当前编辑器，继续人工修改、保存和发布。
AI 通过后端访问 OpenAI 兼容接口，失败时保留用户已编辑内容。

## 非目标

- AI 自动发布、批量生成、对历史答卷做分析、RAG、流式输出、多提供商管理。
- 向模型发送账号信息、历史答卷、已有问卷内容、素材文件或凭据。

## 验收标准

- AC-01（`用户要求`）：编辑器提供“AI 生成草稿”入口。新增 `POST /api/low_code/questionnaires/:id/ai-draft`，请求只含 `prompt` 与 `questionCount`；prompt 为 1～2000 字的非空需求，questionCount 为 1～20 的整数。后端生成请求只携带该需求、题数和固定生成规则，不自动读取用户的其他数据。
- AC-02（`建议采纳`）：接口按项目响应约定返回已验证的候选 `page_name`、`desc`、`tdk`、`components`，输入题数量等于所选数量。只生成 input、textArea、radio、checkbox、select 及用于题面说明的 titleText，组件/选项 ID 由后端规范化分配，配置满足共享组件契约。使用与保存草稿一致的内容验证，并补足题型、选项与数量校验，不能直接信任模型 JSON。
- AC-03（`用户要求`）：生成期间展示加载，成功后先提供候选预览，用户点击应用后才替换当前编辑内容；应用后可正常增删题目、编辑选项、保存草稿和手动发布。生成响应本身不写入 Page 或 Component，不触发发布。
- AC-04（`建议采纳`）：应用前明确提示将替换标题、描述、TDK 和题目；保留现有主题与填写模式，关闭并清空旧 resultConfig，防止旧评分引用指向已被替换的题目。用户取消应用、请求失败、离开当前问卷或切换账号时不覆盖当前内容；旧请求不能写回另一编辑会话。应用后如需个性化结果，可重新配置本次新题目的规则。
- AC-05（`用户要求`）：只在后端消费 `OPENAI_BASE_URL`、`OPENAI_API_KEY`、`OPENAI_MODEL`，键加入 `deploy/.env.example`（带属性注释），由 Compose 注入 lowcode-api 运行时，本地开发沿用 server 现有环境文件；凭据不进入浏览器产物和镜像层。采用 OpenAI 兼容 Chat Completions 协议。三个键缺失或不完整时仅关闭该功能，明确提示未配置，其他问卷能力可用；不写默认真实地址、key 或虚构模型名。
- AC-06（`建议采纳`）：生成接口使用现有 JWT，缺失/失效 token 拒绝；他人、无效或不存在的问卷 ID 拒绝，不能调用上游。当前问卷已有答卷时沿用编辑保护，提示先复制且不调用上游；不允许借生成接口绕过问卷归属或覆盖保护。
- AC-07（`建议采纳`）：生成设置固定 30 秒上游超时，前端防重复点击。未配置、超时、上游鉴权失败/限流/服务错误分别返回可理解提示，用户可重试；错误中不回传 key、上游原始响应或其他敏感内容，原编辑内容保持不变。
- AC-08（`建议采纳`）：上游空内容、非 JSON、错误字段类型、非法题型、无效选项或题数不符均作为无效草稿拒绝，不显示为可应用结果；原内容保持不变。允许的纯文本题面和选项按现有安全文本方式显示，不把模型任意 HTML 当页面执行。
- AC-09（`建议采纳`）：真实兼容服务下，用户验收“一段需求→生成候选→应用→人工编辑→保存→手动发布”的完整体验及内容质量。不执行服务器部署。

## 验收方式

`A 人工验收`。Agent 完成受影响模块机器门、AC-06 的认证/归属/编辑保护失败测试、AC-07/08 的仓库内故障测试和独立代码审查；真实生成质量与完整体验由用户在本单元确认，不另开验收单元。

## 涉及的当前事实

- [questionnaire-design.md](../../specs/questionnaire-design.md)「编辑与草稿」「数据契约」：候选生成、应用、编辑保护和数据出站范围。
- [frontend.md](../../specs/frontend.md)「状态与组件体系」「数据契约」：生成预览、应用确认及会话隔离。
- [backend.md](../../specs/backend.md)「启动与全局行为」「数据契约」：受保护生成接口、上游适配与错误语义。
- [dev-environment.md](../../context/dev-environment.md)「配置」：AI 可选配置的加载。

## 依赖

- LC-007：`packages/client/src/pages/editor.tsx`、`packages/client/src/api/questionnaires.ts`、`packages/share/src/types/entity/questionnaire.ts`

## 批准记录

- 批准依据：`2026-11-08` 用户一次批准本线 spec、plan 及所有“建议采纳”候选边界；OpenAI 兼容接口与 base URL、key、model 统一配置均在范围内。
- 批准时间：`2026-11-08`
- 特殊授权：直接在 master 串行实施；授权线内本地提交与推送至 origin/master，临时 active 上限 6，归档后恢复默认 3。在线尾等待用户确认真实 AI 效果后归档整线。
- 接力探针（`2026-11-08`）：提交授权通过；commit-msg 样例通过（`bash scripts/hooks/commit-msg`，本轮文档暂存状态）；本地项目 `F:\react_project\lowcode` 已匹配；配置探针改由用户手动完成，`python scripts/validate_docs.py --env-keys` 报无可检查的本地配置。真实 AI 配置由用户准备，Agent 不读取环境文件。
