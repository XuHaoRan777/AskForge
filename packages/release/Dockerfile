# lowcode-release 镜像：Next.js 发布端（动态服务端渲染）。
# 构建时必须传 NEXT_PUBLIC_API_BASE_SERVICE_URL（浏览器提交答卷用的公网后端地址，package.ps1 从 deploy/.env 读取），改了要重新打包。
# 服务端渲染读取运行时变量 RELEASE_INTERNAL_API_BASE_URL，由 Compose 设为 Docker 网络内的 lowcode-api。
#   docker build -f packages/release/Dockerfile --build-arg NEXT_PUBLIC_API_BASE_SERVICE_URL=https://<域名>/api -t lowcode-release .

ARG NODE_IMAGE=node:24.19.0-bookworm-slim
FROM ${NODE_IMAGE} AS base
ARG NPM_REGISTRY=https://registry.npmmirror.com
ENV npm_config_registry=${NPM_REGISTRY}
RUN npm install -g pnpm@12.11.2
WORKDIR /app

FROM base AS manifests
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/share/package.json packages/share/package.json
COPY packages/server/package.json packages/server/package.json
COPY packages/client/package.json packages/client/package.json
COPY packages/release/package.json packages/release/package.json

FROM manifests AS deps
RUN pnpm install --frozen-lockfile --filter @lowcode/release --filter @lowcode/share

FROM deps AS builder
ARG NEXT_PUBLIC_API_BASE_SERVICE_URL
RUN test -n "$NEXT_PUBLIC_API_BASE_SERVICE_URL" || (echo "NEXT_PUBLIC_API_BASE_SERVICE_URL 未设置" >&2 && exit 1)
ENV NEXT_PUBLIC_API_BASE_SERVICE_URL=${NEXT_PUBLIC_API_BASE_SERVICE_URL} \
    NEXT_TELEMETRY_DISABLED=1
COPY packages/share packages/share
COPY packages/release packages/release
RUN pnpm --filter @lowcode/share build && pnpm --filter @lowcode/release build

FROM manifests AS prod-deps
RUN pnpm install --frozen-lockfile --prod --filter @lowcode/release --filter @lowcode/share

FROM ${NODE_IMAGE} AS runner
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=prod-deps /app/node_modules node_modules
COPY --from=prod-deps /app/packages/share/node_modules packages/share/node_modules
COPY --from=prod-deps /app/packages/release/node_modules packages/release/node_modules
COPY --from=builder /app/packages/share/package.json packages/share/package.json
COPY --from=builder /app/packages/share/dist packages/share/dist
COPY --from=builder /app/packages/release/package.json packages/release/package.json
COPY --from=builder /app/packages/release/next.config.mjs packages/release/next.config.mjs
COPY --from=builder --chown=node:node /app/packages/release/.next packages/release/.next
WORKDIR /app/packages/release
USER node
EXPOSE 3000
CMD ["node", "node_modules/next/dist/bin/next", "start", "-p", "3000", "-H", "0.0.0.0"]
