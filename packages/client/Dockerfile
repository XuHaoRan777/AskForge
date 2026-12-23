# lowcode-web 镜像：Node 构建管理端静态文件，再放入 Nginx；/api/ 同源转发到 lowcode-api。
# 三个域名在运行时由 Compose 传入（见 nginx.conf）。构建时必须传 VITE_LOWCODE_PREVIEW_URL（package.ps1 从 deploy/.env 读取），该值会写进静态文件，改了要重新打包。
#   docker build -f packages/client/Dockerfile --build-arg VITE_LOWCODE_PREVIEW_URL=https://<发布端域名>/submit -t lowcode-web .

ARG NODE_IMAGE=node:24.19.0-bookworm-slim
ARG NGINX_IMAGE=nginx:1.29-alpine
FROM ${NODE_IMAGE} AS base
ARG NPM_REGISTRY=https://registry.npmmirror.com
ENV npm_config_registry=${NPM_REGISTRY}
RUN npm install -g pnpm@12.11.2
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/share/package.json packages/share/package.json
COPY packages/server/package.json packages/server/package.json
COPY packages/client/package.json packages/client/package.json
COPY packages/release/package.json packages/release/package.json
RUN pnpm install --frozen-lockfile --filter @lowcode/client --filter @lowcode/share

FROM deps AS builder
ARG VITE_LOWCODE_PREVIEW_URL
RUN test -n "$VITE_LOWCODE_PREVIEW_URL" || (echo "VITE_LOWCODE_PREVIEW_URL 未设置" >&2 && exit 1)
# 接口走同源 /api，由本镜像的 Nginx 转发，不依赖公网域名。
ENV VITE_API_BASE_SERVICE_URL=/api \
    VITE_LOWCODE_PREVIEW_URL=${VITE_LOWCODE_PREVIEW_URL}
COPY packages/share packages/share
COPY packages/client packages/client
RUN pnpm --filter @lowcode/share build && pnpm --filter @lowcode/client run build:prod

FROM ${NGINX_IMAGE} AS runner
RUN rm /etc/nginx/conf.d/default.conf
# 官方镜像启动时把 templates/*.template 里的 ${WEB_DOMAIN} 等替换后写到 conf.d/；只替换这三个变量，Nginx 自己的 $host 等保持原样。
ENV NGINX_ENVSUBST_FILTER="^(WEB|RELEASE|API)_DOMAIN$"
COPY packages/client/nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=builder /app/packages/client/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
