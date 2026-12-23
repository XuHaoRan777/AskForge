# lowcode-api 镜像：只打包 NestJS 后端，不写入任何 .env；运行配置由 Compose 从部署目录的 .env 注入。
# 在仓库根目录：docker build -f packages/server/Dockerfile -t lowcode-api .
# 国内拉不到 Docker Hub 时：--build-arg NODE_IMAGE=docker.m.daocloud.io/library/node:24.19.0-bookworm-slim
# package.ps1 检测到 Hub 元数据失败时也会自动改用该镜像源重试。

ARG NODE_IMAGE=node:24.19.0-bookworm-slim
FROM ${NODE_IMAGE} AS base
ARG NPM_REGISTRY=https://registry.npmmirror.com
ENV npm_config_registry=${NPM_REGISTRY}
RUN npm install -g pnpm@12.11.2
WORKDIR /app

# 工作区清单齐全，--frozen-lockfile 才能按根锁文件安装。
FROM base AS manifests
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/share/package.json packages/share/package.json
COPY packages/server/package.json packages/server/package.json
COPY packages/client/package.json packages/client/package.json
COPY packages/release/package.json packages/release/package.json

FROM manifests AS deps
RUN pnpm install --frozen-lockfile --filter @lowcode/server --filter @lowcode/share

FROM deps AS builder
COPY packages/share packages/share
COPY packages/server packages/server
RUN pnpm --filter @lowcode/share build && pnpm --filter @lowcode/server build

# 单独安装生产依赖，不从带开发依赖的 builder 复制 node_modules。
FROM manifests AS prod-deps
RUN pnpm install --frozen-lockfile --prod --filter @lowcode/server --filter @lowcode/share

FROM ${NODE_IMAGE} AS runner
ENV NODE_ENV=production
WORKDIR /app
# 保留 pnpm 隔离依赖的相对路径，以及 @lowcode/share 的工作区链接目标。
COPY --from=prod-deps /app/node_modules node_modules
COPY --from=prod-deps /app/packages/share/node_modules packages/share/node_modules
COPY --from=prod-deps /app/packages/server/node_modules packages/server/node_modules
COPY --from=builder /app/packages/share/package.json packages/share/package.json
COPY --from=builder /app/packages/share/dist packages/share/dist
COPY --from=builder /app/packages/server/package.json packages/server/package.json
COPY --from=builder /app/packages/server/dist packages/server/dist
# 上传接口的 multer 临时目录相对工作目录，运行用户须可写。
RUN mkdir -p /app/packages/server/__temps__ && chown node:node /app/packages/server/__temps__
WORKDIR /app/packages/server
USER node
EXPOSE 3000
CMD ["node", "dist/src/main"]
