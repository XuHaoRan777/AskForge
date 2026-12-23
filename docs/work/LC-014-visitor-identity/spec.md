# 访问者识别

> ID：`LC-014`
>
> 状态：`approved`

## 目标

把访问者识别从"IP + 浏览器标识的哈希"换成"浏览器本地随机 ID"，避免同一办公网、同一浏览器型号的多个访客互相覆盖答卷。

## 非目标

- 不做访客登录、不做手机号验证、不做防刷票；接受清除本地存储、换浏览器或换设备后可以再次提交。
- 不迁移历史答卷的 `component_data.user` 字段，保持原哈希值。本单元上线即意味着所有历史访客的"已提交"识别失效，他们可以再填一份；创建者如需阻止，可将旧问卷设为停止或过期。
- 不改问卷提交体的业务字段、不改已提交查询以外的接口语义（停止、未开始、过期、无答卷覆盖保护等沿用）。
- 不跨问卷做访客行为分析，不新增跨问卷统计字段。
- 浏览器无痕模式或禁用了 `localStorage` 时，每次打开问卷会生成新访客 ID，视作允许重复提交，不做额外处理。

## 验收标准

- AC-01（`用户要求`）：发布端首次访问任意问卷时，在当前发布端域名下的 `localStorage` 生成一个 v4 UUID 作为访客 ID，存储键为固定名称；同一浏览器的后续访问与其他问卷复用该 ID。清除存储、换浏览器或换设备时重新生成，视作新访客。
- AC-02（`用户要求`）：`GET /low_code/is_question_data_posted` 和 `POST /low_code/question_data` 改用请求参数中的访客 UUID 作为 `component_data.user`；服务端严格校验 UUID 格式。查询接口在 UUID 缺失或格式非法时返回"未提交"，保证页面可继续渲染；提交接口在 UUID 缺失或格式非法时拒绝请求，保证不写入无效数据。服务端不再计算 IP + UA 哈希，不再调用 `SecretTool.getSecret(ip + ua)`。
- AC-03（`用户要求`）：历史答卷的 `component_data.user` 不迁移，保留原哈希值；新访客 UUID 的格式与旧哈希不同，不会产生撞号。创建者查看历史答卷、导出与统计不受影响。
- AC-04（`建议采纳`）：共享类型 `PostQuestionDataRequest` 新增 `visitorId: string`；已提交查询参数加入 `visitorId`。共享函数 `isQuestionnaireVisitorId(value)` 校验 UUID v4 格式。
- AC-05（`建议采纳`）：一份答卷的覆盖语义保持不变——同一访客 UUID 第二次提交更新原答卷，不同 UUID 视为不同访客各自新增答卷。
- AC-06（`建议采纳`）：发布端在首次渲染提交入口前确保访客 ID 已就绪；访客 ID 作为提交体和查询参数的一部分，由发布端自动带上，答题人不感知。无痕或禁用 `localStorage` 时降级为"每次会话生成临时 ID"，仅本次页面会话内保持一致。
- AC-07（`建议采纳`）：请求头继续记录 IP、UA 和 `Request-ID` 以便异常排查，不参与访客识别；日志写入行为与现有脱敏策略一致。
- AC-08（`建议采纳`）：问卷停止、未开始、已过期或不存在时提交仍被拒绝，访客 ID 变化不绕过这些限制。`is_question_data_posted` 与 `question_data` 两个接口本身不要求 JWT，仍按匿名调用。

## 验收方式

`A 人工验收`。Agent 跑机器门、服务端接口单元与集成测试（UUID 格式缺失/非法、同一 UUID 覆盖、两个 UUID 独立新增、历史哈希不被新 UUID 撞到、问卷状态保护）、最终代码审查；多访客场景（办公网、不同浏览器、清存储重填、无痕）由用户在真实页面确认。

## 结构与契约

- 共享类型 `PostQuestionDataRequest` 与已提交查询参数新增 `visitorId: string`；新增 `isQuestionnaireVisitorId` 校验函数（AC-02、AC-04）。
- 后端：`low-code.controller.ts` 两个接口参数改为读取访客 UUID，`low-code.service.ts` 的 `isQuestionDataPosted` 与 `postQuestionData` 签名同步变化；移除 `SecretTool.getSecret(ip + ua)` 的用法（AC-02）。
- 发布端：新增 `visitorId.ts` 工具，首次访问生成 UUID 并写入 `localStorage`，无痕/禁用存储时退回本次会话内的临时 ID；`antdLowCodeSubmitApi.ts` 两个调用点自动带上访客 ID（AC-01、AC-06）。
- 不改数据库表、列或迁移；`component_data.user` 用途从"IP + UA 哈希"扩展为"访客 UUID 或历史哈希"（AC-03）。

## 涉及的当前事实

- [`questionnaire-design.md`「访问与提交」](../../specs/questionnaire-design.md#访问与提交)：访客识别与覆盖语义。
- [`questionnaire-design.md`「数据契约（归档时再生成）」](../../specs/questionnaire-design.md#数据契约归档时再生成)：提交请求共享类型。
- [`backend.md`「数据契约（归档时再生成）」](../../specs/backend.md#数据契约归档时再生成)：两个接口的参数与实体用途说明。
- [`frontend.md`「发布端」](../../specs/frontend.md#发布端)：发布端访客 ID 生成与自动携带。
- [`frontend.md`「数据契约（归档时再生成）」](../../specs/frontend.md#数据契约归档时再生成)：发布端提交 API 新字段。

## 依赖

- 无

## 批准记录

- 批准依据：`2026-11-17` 用户在本会话说"建议采纳的都加上，落盘"，批准本规格全部 AC 与计划任务表。
- 批准时间：`2026-11-17`
- 特殊授权：用户授权提交本次 LC-014 文档；实施阶段的代码提交、推送与发布仍须另行授权。
