# 问卷设计、发布与提交

代码（归档时再生成）：管理端 `packages/client/src/pages/editor.tsx`、`src/pages/editor/EditorCanvas.tsx`、`src/pages/editor/DraftPreview.tsx`、`src/pages/editor/AiDraftButton.tsx`、`src/pages/editor/rightpanel/ThemeFields.tsx` 与 `src/store/page.ts`；后端 `packages/server/src/low-code/questionnaire-management.ts`、`low-code.service.ts`、`low-code.controller.ts`、`questionnaire-ai-draft.ts`、`questionnaire-ai-client.ts`；迁移 `packages/server/src/migrations/2026-11-16-questionnaire-rules.sql`；发布端 `packages/release/src/app/submit/[id]/page.tsx`、`src/components/ComponentRender.tsx`；共享生命周期配置与页面 `packages/share/src/utils/questionnaireTheme.ts`、`src/components/QuestionnaireLifecyclePages.tsx`，分支和结果类型与计算 `packages/share/src/types/entity/questionnaire.ts`、`src/utils/questionnaireBranching.ts`、`src/utils/questionnaireResults.ts`，管理端结果规则编辑 `packages/client/src/pages/editor/rightpanel/ResultFields.tsx`、`ResultRuleSortable.tsx`。

## 编辑与草稿

进入 `/editor/:id` 后按问卷 ID 读取云端草稿；编辑器组件、页面属性、选中、复制及撤销重做状态按问卷会话隔离。预览使用当前问卷编辑内容，不读取旧的全局本地草稿。

当前用户尚无已发布页时，该接口成功响应的 `data` 为 `null`；编辑器清空组件、排序、选中及复制状态，显示空画布并提示可开始创建页面。并发读取复用同一请求；页面数据格式无效、请求失败或草稿解析异常时给出错误提示，捕获初始化异步异常。公开发布页读取接口不随此调整改变行为。

左侧按类型 `push` 组件，前端 ID 为 `ulid()`，排序在 `sortableCompConfig`。画布按排序渲染，`@dnd-kit` 拖拽；选中写入 `currentCompConfig`。页面级字段：`title`、`description`、`tdk`、`theme`、`fillMode`、`resultConfig`。工具栏支持删、复制、粘贴、上移、下移；`mobx-shallow-undo` 提供撤销/重做。

右侧默认显示组件属性页签；全局属性表单的标题、描述、TDK 随页面 store 更新，异步加载的页面配置和左上角快捷编辑标题会同步显示在表单中，表单编辑也写回 store。

AI 草稿在一次上游调用中生成题目和用户勾选的结果规则。题目和规则分段校验；题目有效而规则无效时仍保留题目候选并省略规则。候选规则可编辑和试算；仅应用问卷会清空原结果规则，应用问卷与结果会一并替换规则。生成和应用都不会自动保存或发布；关闭结果生成时只提供问卷候选。提示词的结构示例给出单选、多选、下拉各一条带选项的题目和一条带条件的完整规则（条件写在规则字段最前）：模型照抄示例，示例缺字段时它会漏写，选择题缺选项会让整份草稿被拒，规则缺条件会让整组结果被丢。

填写模式在全局属性中选择整页或逐题，缺省整页；随云端草稿保存、重新进入和复制保留。保存和发布拒绝非法模式并保留原内容。

草稿可包含一条主线和若干支线。每个组件通过 `options.lineId` 归属一条线，省略时属于主线；每条线内按组件顺序排列。填写页底部用下拉框选择主线或支线，可新建支线；支线的重命名和删除在操作菜单中，主线没有这两个操作。删除仍被选项引用的支线时提示并拒绝；未被引用的支线删除时连同其组件一起删除。单选题和未启用多选的下拉题可将选项指向另一条线或结束问卷。支线可设置答完后返回来源位置或结束问卷；只有支线显示该设置，去向也以只读说明显示在画布题目列表末尾。编辑器底栏将选中去向用短文案展示，完整去向保留在选项和画布说明中。底栏与结尾说明是 AC-03、AC-04 的展示调整，不改变分支产品行为。

品牌主题随云端草稿保存、重新进入和复制保留，编辑会话按问卷重建主题；预览使用当前未保存的主题。主题展示入口见 [管理端与发布端](frontend.md#状态与组件体系)。主题颜色默认为“清爽蓝”，保存和发布都验证主题：只接受指定 preset、字符串类型的可选素材/文案字段，以及布尔开关、受支持布局和对应文案类型；非法或附加字段明确拒绝并保留原草稿，发布失败不改已有发布快照。

编辑器画布提供“欢迎页 / 填写页 / 结束页”页签，默认进入填写页；未启用的欢迎页和结束页不可进入。品牌主题可分别启用两页，使用一个同步作用于两页的固定样式套装，并编辑欢迎语、按钮文案或感谢语；关闭当前页后回到填写页且保留配置。样式套装包括“简约”“远山叠影”“纸感信笺”“柔光环绕”，选择器使用下拉框。欢迎页显示问卷标题、欢迎语和可选品牌 Logo；结束页使用相同的样式套装并垂直居中显示感谢语，不显示封面图。草稿预览演示完整流程但不写入答卷。

结果卡可开关，随云端草稿、重新进入和复制保留。单选、多选、下拉按选项 ID 配置 0～100 整数分，未配置为 0，多选去重后累加；文本与展示不计分。规则按顺序匹配，一条规则内所有选项或分数条件都满足才命中，采用第一条命中规则，否则使用默认结果；没走到条件引用的题或线时，该条件不满足。分数条件可按全部题或指定答题线计算，分数范围允许重叠；仅在纯分数规则被前序纯分数规则覆盖，或相同选项条件下后序分数范围被前序包含时提示不会命中，不阻止保存。最多 20 条规则，不含默认结果；新增规则带空条件，未完成条件就地标示并在保存时逐条提示，空条件规则不能保存。删除题、选项或答题线会移除关联分值和条件，但保留规则本身。编辑器提供按分数分档和按单选题分类的快捷生成，生成规则追加在末尾；答案试算不写库。编辑器与服务端共用严格校验，非法保存/发布保留原内容。配置入口见 [管理端与发布端](frontend.md#状态与组件体系)。

编辑器提供可选的“AI 生成草稿”入口。创建者输入需求和输入题数量，可选排版增强、欢迎页与结束页文案以及结果分类；分类数量为 2～10（含默认结果），可填写额外需求。排版增强只允许标题、分隔线和提示组件。后端验证问卷归属及无答卷编辑保护后，先生成问卷候选，再根据候选选择题生成结果规则，不读取真实答卷。AI 结果接口保持旧结构，仍返回选项分值、互不重叠的总分区间和默认结果；服务端先把区间转换为规则进行可达性验证，管理端候选应用前也转换为新规则。候选可编辑和试算。结果阶段失败或取消时保留问卷候选，可重试结果或仅应用问卷。确认应用替换标题、TDK 和题目；仅应用问卷时清空旧结果规则，选择生成页面文案时更新相应文案，保留页面详情、主题其余配置及填写模式。生成失败或配置缺失不改当前草稿，候选描述不显示在答卷预览顶部；应用后仍须手动保存和发布。候选生成不会写入 Page、Component 或发布快照。

列表新建后通过编辑器“返回列表”离开时，若尚未成功保存或发布，删除本次新建问卷；删除失败留在编辑页并提示。已有问卷不执行此清理。

## 发布

发布按指定问卷 ID、当前登录用户归属加锁，在事务内验证已保存草稿并检查无答卷后，替换发布组件、元信息、主题、填写模式和结果规则快照，写入新的数据库组件 ID 顺序并返回问卷 ID。`draft.theme` 只属于草稿；公开读取只用 `page.theme`，未发布的主题编辑不影响访问者。`draft.fillMode` 同样只属于草稿，公开模式只读 `page.fill_mode`，仅在发布事务中更新；未发布的模式切换不影响访问者。生命周期页配置沿用主题 JSON，不新增数据库列或迁移。快照列与前向迁移见 [后端数据契约](backend.md#数据契约归档时再生成)。

草稿结果规则只存 `draft.resultConfig`，发布事务将题目和显式答题线身份映射到发布身份后保存到 `page.result_config`，供创建者统计按当前发布规则重算；无分支问卷的隐式 `main` 线 ID 保持不变。公开问卷响应不包含该字段，访问者不会接收或看到结果规则。复制时同步映射题目及显式答题线引用，复制后或无答卷重新发布均保持同答案同结果。

分支草稿随 `draft.branching` 保存。发布事务将线 ID、组件所属线与选项跳转一起映射到发布组件身份，并将已发布分支规则写入 `page.branching`；复制时同步重映射线 ID 与组件引用。公开响应只使用已发布分支快照，未发布的分支修改不影响访问者。旧的 NULL 分支快照按无分支问卷处理。

每个账号可有多份问卷，每份草稿和发布投影独立。无答卷时重复发布保持问卷 ID；已有答卷时保存或发布拒绝覆盖并提示复制。编辑器里的组件身份与数据库组件 ID 分离，组件顺序只存在 `page.components`。

## 访问与提交

管理端按问卷 ID 跳转 `/release/:id`，用 `VITE_LOWCODE_PREVIEW_URL` 嵌入发布端。发布端 `GET /low_code/release?id=<id>` 只返回已发布投影，`getComponentByType()` 渲染；输入组件经 `onUpdate` 写入页面内受控值，初始值包含五种输入组件各自的默认值。启用欢迎页时先展示欢迎页并由按钮进入填写页；关闭时直接填写。刷新重新开始本次填写，不保存分步答案。

无分支问卷按既有组件顺序填写；有分支时，整页和逐题模式都按当前答案计算的路径展示。每次路径重算从主线第一题开始，用保留的当前答案重放；已完成线只在当次计算内记录，已填支线答案保留，若当前答案仍走到该支线就继续展示。一次计算中已答完的线再次成为跳转目标时按继续处理。线答完后按 `onFinish` 结束问卷，或返回最近的来源线并从跳转题后继续；来源线也已完成时沿来源栈向上找未完成线，找不到则结束。配置了跳转的单选题或单选下拉题尚未作答时，路径在该题停止，作答后再扩展后续路径。逐题模式只对路径上的输入题分步，并按已有规则附带展示组件；题号与导航随路径更新，上一题沿当前路径回退。整页模式呈现当前已解析路径，补答后更新后续题目。改选分叉选项会重新计算路径；不在当前路径上的已填答案不丢失，路径再次包含时恢复显示。

发布端首次访问时在当前域名的 `localStorage` 写入固定键 `lowcode.visitorId`，值为 UUID v4；同一浏览器的所有问卷共用该 ID。清除存储、换浏览器或设备会生成新 ID。存储不可用时在当前页面会话内复用临时 UUID，允许再次提交。

加载时 `GET /low_code/is_question_data_posted?page_id=<id>&visitorId=<uuid>` 检查是否已提交。缺失或非法访客 UUID 按未提交处理。提交体为 `{ page_id, visitorId, props: [{ id, value }] }`，只包含当前路径上的输入题，路径上的每题都必须有值。后端严格校验 UUID v4，使用当前已发布分支配置独立重算路径，拒绝路径外答案或缺失路径答案，提交失败可修正后重试。`component_data.user` 保存访客 UUID：同一 UUID 已有答卷时更新，不同 UUID 新增答卷；历史哈希保持原值且不迁移。提交失败保留当前步骤和所有答案，显示原因并可重试；提交中锁定输入与导航，同步守卫防止重复提交，成功后发布端置灰。已提交状态查询期间锁定，查询失败显示原因并可重新加载。停止、未开始与过期按既有收集限制提示并禁填；服务端仍独立判定能否提交。选择型组件提交选项 ID，统计时再转文案。

后端确认提交成功后显示已启用的结束页；关闭结束页时显示通用成功提示。整页和逐题模式行为一致，提交失败保留填写状态和答案以便重试。公开响应与提交响应不包含分数、结果分类或评分规则；访问者不会看到结果卡。已提交访客重新打开仅显示提交状态，不用 posted 布尔值推算历史分数。

## 没有的

- 发布不覆盖已有答卷；需要内容修改时复制为新问卷草稿
- 没有题目级必填开关，发布端只检查输入组件是否有值
- 访问者不是登录用户
- 没有问卷版本号或快照表
- AI 生成不会自动应用、保存或发布；真实生成质量取决于管理员配置的兼容服务

管理端问卷列表按服务端返回的创建时间和修改时间展示序号、创建时间、修改时间；时间为 epoch 毫秒，历史数据无可用时间时显示 `-`。

## 数据契约（归档时再生成）

组件类型由 `@lowcode/share` 定义。

| 分类 | 类型 |
| --- | --- |
| 展示 | `video`、`swiper`、`qrcode`、`card`、`list`、`image`、`titleText`、`split`、`richText`、`empty`、`alert` |
| 文本输入（`inputComponentTypes`） | `input`、`textArea` |
| 选择输入（`selectComponentTypes`，亦属输入） | `radio`、`checkbox`、`select` |

共享提交请求 `PostQuestionDataRequest` 包含 `page_id`、`visitorId` 和 `props`；`isQuestionnaireVisitorId(value)` 校验 UUID v4。

表字段见 [`backend.md`](backend.md)「数据契约」。共享类型：`packages/share/src/types/entity/low-code.ts`、`packages/share/src/types/entity/questionnaire.ts`、`packages/share/src/types/request/low-code.ts`。`QuestionnaireContent.theme` 可省略，内容为 `{ preset: 'default'|'ocean'|'warm', pageLayout?: 'centered'|'cover'|'card'|'orbit', logoUrl?: string, coverUrl?: string, welcomeText?: string, welcomePage?: { enabled: boolean, layout: 'centered'|'cover'|'card'|'orbit', buttonText?: string }, endPage?: { enabled: boolean, layout: 'centered'|'cover'|'card'|'orbit', thankYouText?: string } }`，不接受额外字段；`pageLayout` 是欢迎页与结束页共用的样式套装，嵌套 `layout` 为兼容旧记录保留，存在 `pageLayout` 时两页统一采用它。页面配置字段及布局值严格校验。`coverUrl` 为兼容历史草稿保留的字段，编辑器不再提供配置入口，生命周期页面不再渲染封面图；Logo、欢迎语和页面文案仍可配置。旧主题缺少 `welcomePage.enabled` 时，以 Logo、封面或欢迎语是否非空推导欢迎页开关；显式开关优先，因此保存关闭后保留素材也不会重新启用。结束页缺省关闭；主题缺省或无法用于展示时使用“清爽蓝”。`PublishedQuestionnaire.theme` 允许空值以兼容旧发布页，公开投影不含 `resultConfig`。`QuestionnaireContent.fillMode` 与 `PublishedQuestionnaire.fillMode` 为可选 `all|step`，缺省按 `all` 处理。`QuestionnaireStatistics` 是创建者接口投影，包含已发布 `resultConfig` 或 null、答题线、输入组件及答卷；该接口要求 JWT 并验证问卷归属。AI 草稿请求包含 `prompt`、`questionCount`，可选 `enhanceLayout`、`generateWelcomePage`、`generateEndPage`、`generateResults`、`resultCount`；合并响应为 `{ page_name, desc, tdk, components, pageCopy?, resultConfig? }`，题目字段及页面文案经校验，结果规则遵循下述 `QuestionnaireResultConfig` 结构并映射回本次候选组件与选项 ID。结果规则无效时响应保留有效题目并省略 `resultConfig`；未请求结果生成时也不返回 `resultConfig`。

`QuestionnaireContent.resultConfig` 可省略，公开类型 `PublishedQuestionnaire` 不定义 `resultConfig`；创建者 `QuestionnaireStatistics.resultConfig` 可省略或为 NULL。配置只含 `{ enabled, optionScores, rules, fallback }`；分值项只含 `{ componentId, optionId, score }`；规则只含 `{ title, description?, conditions }`；条件为 `{ kind: 'option', componentId, optionId }` 或 `{ kind: 'score', lineId, min, max }`，分数条件的 `lineId` 为 `'all'` 或现有答题线 ID，无分支问卷使用隐式 `main`。`min`、`max` 为非负安全整数且 `min <= max`；规则最多 20 条。默认结果只含 `{ title, description? }`，各层均不接受额外字段。AI 草稿生成要求结果规则恰为请求结果总数减一条（含默认结果共 2～10 类），分数条件 `lineId` 固定为 `'all'`，选项引用仅指向同次生成的选择题和选项。AI 结果分类已使用此规则结构，不再返回旧区间响应或调用 `migrateRangesToRules` 转换。

`QuestionnaireContent.branching` 可省略，形状为 `{ lines: { id, name, onFinish: 'return'|'end' }[] }`，首条线为主线；组件 `options.lineId` 可省略（表示主线），选项 `nextLine` 可省略（表示继续），或为某条线 ID / `'end'`。仅单选题与未开启多选的下拉题接受 `nextLine`。`PublishedQuestionnaire.branching` 可省略或为 NULL；发布快照中的线 ID 与组件/选项引用已映射到发布身份。`QuestionnaireStatistics.components[]` 的输入题含 `reachedCount`，表示按当前发布配置重算路径后到达该题的答卷数。路径类型和规则实现见 `packages/share/src/utils/questionnaireBranching.ts`。

## 修订记录

- `2026-12-03`：AI 提示词示例补全三种选择题的选项和规则条件，修复结果分类偶发被整组丢弃、下拉题缺选项导致整份草稿被拒。
- `2026-11-17`：LC-014 将访客识别改为发布端域名下共享的 localStorage UUID v4；同一访客覆盖答卷，历史哈希保留。
- `2026-11-17`：LC-013 将 AI 问卷与结果规则合并为一次生成调用；规则无效时保留题目候选，候选规则可编辑、试算并按用户选择应用。
- `2026-11-16`：LC-012 将结果分类改为按顺序匹配的选项/分数条件规则；旧区间迁移及 AI 结果换算进入新结构，统计仅按当前已发布规则展示。
- `2026-11-16`：LC-011 增加答题线、选项跳转、按当前答案重算的填写路径、发布快照与到达人数统计；编辑器线选择和去向栏采用紧凑下拉及支线操作菜单，支线结尾显示只读去向说明，展示回修不改变分支行为。

- `2026-11-12`：品牌主题默认使用“清爽蓝”；欢迎页与结束页共用一个样式套装，提供简约、远山叠影、纸感信笺和柔光环绕四套布局，移除生命周期封面图展示并保留 Logo 配置。

- `2026-11-12`：AI 草稿支持分阶段生成页面文案和结果规则，候选可编辑试算；新建未保存问卷返回列表时清理。

- `2026-11-11`：问卷配置欢迎页与结束页固定布局及答题流程；公开问卷和提交响应不再包含结果规则或结果分类，结果规则仅供创建者统计使用。
- `2026-11-10`：编辑器支持 AI 候选草稿预览与确认应用；生成只读当前问卷授权与配置，不自动保存或发布，应用保留页面详情、主题/填写模式并清空旧结果规则，候选描述不展示在答卷预览顶部。

- `2026-11-09`：支持可配置选项分值、区间和默认结果，编辑器可试算；复制/发布映射计分引用，成功提交显示主题结果卡，刷新仅保留提交状态。

- `2026-11-09`：支持保存与发布填写模式；逐题导航保留默认值和本次答案，最终一次提交，失败可重试，兼容旧整页问卷。

- `2026-11-09`：品牌主题随草稿保存、复制和发布保留；非法主题保存/发布被拒绝，未发布主题修改与公开快照隔离。

- `2026-10-18`：LC-001 支持同一账号多问卷、云端草稿与独立发布投影；有效时间采用北京时间分钟边界，手动停止可恢复；已有答卷的内容修改转为复制流程，删除级联组件和答卷。编辑器状态按问卷及账号隔离。
- `2026-10-19`：管理端问卷列表增加序号、创建时间和修改时间；服务端列表投影与 `page` 表补充 epoch 毫秒时间字段。
