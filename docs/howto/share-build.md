# 修改共享包后必须先构建

改 `packages/share` 的类型、工具或展示组件时执行：

1. 修改 `@lowcode/share`。
2. 运行 `pnpm --filter @lowcode/share build`（根入口为 `pnpm run "build share"`）。
3. 再修改或验证依赖它的 `client`、`server`、`release`。

不要为 share 启动开发服务器：`@lowcode/share` 没有 `dev` 脚本。`unbuild` 已把 `react`、`react-dom`、`antd`、`@ant-design/icons` 标为 external，新增共享组件依赖时先确认是否应外置。
