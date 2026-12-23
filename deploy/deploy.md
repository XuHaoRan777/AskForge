# 三端打包与服务器部署

打包或部署 lowcode-api、lowcode-web、lowcode-release 时读。compose、打包脚本和本页在 `deploy/`，Dockerfile 在各端目录 `packages/<端>/Dockerfile`；配置键只在 [`.env.example`](.env.example) 定义，本页不复制键表。

## 拓扑

| 容器 | 镜像 / 包 | 容器内端口 | 网络 | 说明 |
| --- | --- | --- | --- | --- |
| `lowcode-web` | `lowcode-web:latest` / `lowcode-web.tar` | 80 | `lowcode-internal`、`uc-docker-net-shared` | 入口。Nginx 按 Host 分流：管理端域名给静态文件和同源 `/api/`，发布端域名转 `lowcode-release:3000`，后端域名转 `lowcode-api:3000` |
| `lowcode-release` | `lowcode-release:latest` / `lowcode-release.tar` | 3000 | `lowcode-internal` | Next.js 发布端；服务端渲染经 `http://lowcode-api:3000/api` 直连后端 |
| `lowcode-api` | `lowcode-api:latest` / `lowcode-api.tar` | 3000 | `lowcode-internal`、`uc-docker-net-shared` | NestJS；接共享网络只为访问 `ucloud-mysql`、`ucloud-redis` |

| 域名 | 用途 |
| --- | --- |
| `lowcode-web.codexu-studio.com` | 管理端（登录、编辑、统计） |
| `lowcode-release.codexu-studio.com` | 发布端，访客打开 `/submit/<id>` 填问卷 |
| `lowcode-api.codexu-studio.com` | 后端公网接口，发布端浏览器提交答卷时用；管理端走同源 `/api/`，不用它 |

所有容器都不映射宿主机端口。服务器 80/443 归共享边缘代理 `edge-caddy`（`/home/apps/edge-caddy`），它终止 HTTPS、申请证书，经 `uc-docker-net-shared` 把三个域名都转给 `lowcode-web:80`。共享网络上还有别的项目，跨服务访问一律用 `lowcode-` 开头的容器名。

后端不按客户端 IP 做限流或审计，所以没有可信代理配置。

## 配置

只有一份 `deploy/.env`，由 [`.env.example`](.env.example) 复制后填写；本机打包和服务器用同一份。

- 构建时：`VITE_LOWCODE_PREVIEW_URL` 写进 lowcode-web，`NEXT_PUBLIC_API_BASE_SERVICE_URL` 写进 lowcode-release 的浏览器代码。模板已按上面的域名填好。这两个值改了必须重新打包对应镜像，只改服务器 `.env` 不生效。
- 运行时：三个域名给 lowcode-web 的 Nginx；MySQL、Redis、OSS、JWT、AI 键给 lowcode-api。Compose 按各服务的 `environment` 分配，每个容器只拿到自己用的键。新增配置键要同时改 `.env.example` 和 `docker-compose.yml` 对应服务的 `environment`，否则容器读不到。
- 主机名写容器名，端口写容器内端口：`MYSQL_HOST=ucloud-mysql`、`MYSQL_PORT=3306`、`REDIS_HOST=ucloud-redis`、`REDIS_PORT=6379`。不能写 `127.0.0.1`，在容器里它指向容器自己。
- 值不加引号，等号两边不留空格，不写行尾注释。`JWT_SECRET` 用 `openssl rand -hex 32` 生成新的，不要沿用本机开发的值。

## 本机打包（Win11）

前提：Docker Desktop 正常运行，`deploy/.env` 已从模板复制，构建时的两个键已填。在仓库根目录执行：

```powershell
.\deploy\package.ps1
```

只打部分镜像，或只导出本机已有镜像：

```powershell
.\deploy\package.ps1 api
.\deploy\package.ps1 web release
.\deploy\package.ps1 api -SkipBuild
```

产物是 `deploy/lowcode-api.tar`、`deploy/lowcode-web.tar`、`deploy/lowcode-release.tar`，不入库。新包完整生成后才替换旧包，失败时旧包保留。Docker Hub 拉取失败时脚本自动改用 daocloud 镜像源重试一次；也可用 `LOWCODE_NODE_IMAGE`、`LOWCODE_NGINX_IMAGE` 指定基础镜像，用 `LOWCODE_NPM_REGISTRY` 指定 npm 源（默认 npmmirror）。
## 本机冒烟

本机没有共享网络、`ucloud-mysql`、`ucloud-redis` 和边缘代理，用覆盖文件 [`docker-compose.local.yml`](docker-compose.local.yml)：共享网络换成本地网络，lowcode-web 映射到 `127.0.0.1:8080`。冒烟用的 `.env` 把 `MYSQL_HOST`、`REDIS_HOST` 改成 `host.docker.internal`，端口写本机映射端口；不要把这份 `.env` 传到服务器。

```powershell
docker compose -f deploy/docker-compose.yml -f deploy/docker-compose.local.yml up -d
```

```powershell
curl.exe -H "Host: lowcode-web.codexu-studio.com" http://127.0.0.1:8080/
```

```powershell
docker compose -f deploy/docker-compose.yml -f deploy/docker-compose.local.yml down
```

## 边缘站点片段

在服务器上写 `/home/apps/edge-caddy/conf/sites/lowcode.caddy`。三个域名都转给 `lowcode-web:80`，Host 原样转发，lowcode-web 再按 Host 分流：

```caddy
lowcode-web.codexu-studio.com, lowcode-release.codexu-studio.com, lowcode-api.codexu-studio.com {
	log {
		output file /var/log/caddy/lowcode-access.log {
			roll_size 50MiB
			roll_keep 5
		}
	}
	reverse_proxy lowcode-web:80
}
```

片段只做转发。上传大小（50m）和 AI 生成问卷的读超时（180 秒）在 lowcode-web 的 [`nginx.conf`](../packages/client/nginx.conf) 里，跟代码一起改。Caddy 默认会写入真实客户端 IP，读超时默认不限，这里不用加。改了域名时，这里、`.env` 的三个 `*_DOMAIN` 和两个构建时地址要一起改，构建时地址改了要重新打包 web 和 release。

片段改完后校验并热加载，不影响服务器上其他站点：

```bash
cd /home/apps/edge-caddy
docker run --rm -v "$PWD/conf:/etc/caddy" caddy:2-alpine caddy validate --config /etc/caddy/Caddyfile
docker exec edge-caddy caddy reload --config /etc/caddy/Caddyfile
```
## 首次部署

DNS 先把三个域名解析到服务器，边缘申请证书要用。

1. 确认共享网络和两个基础容器都在：

```bash
docker network inspect uc-docker-net-shared --format '{{range .Containers}}{{.Name}} {{end}}'
```

   输出里应有 `ucloud-mysql`、`ucloud-redis`、`edge-caddy`。不在的用 `docker network connect uc-docker-net-shared <容器名>` 接入，不要重建网络。

2. 在 ucloud-mysql 里建好 `MYSQL_DATABASE` 对应的库，按文件名顺序执行 `packages/server/src/migrations/*.sql`。镜像启动不会自动建表或迁移（TypeORM `synchronize: false`）。
3. 从本机上传 compose、`.env` 和三个包，平铺在部署目录：

```powershell
scp deploy/docker-compose.yml deploy/.env deploy/lowcode-api.tar deploy/lowcode-web.tar deploy/lowcode-release.tar <用户>@<服务器>:/home/apps/lowcode/
```

4. 服务器上加载并启动：

```bash
cd /home/apps/lowcode
docker load -i lowcode-api.tar
docker load -i lowcode-web.tar
docker load -i lowcode-release.tar
docker compose up -d
docker compose ps
docker compose logs --tail=50 lowcode-api
```

   lowcode-api 日志里出现 `Missing required environment variable: <键名>` 时，补 `.env` 后 `docker compose up -d lowcode-api`。

5. 写边缘站点片段并热加载（见上一节），然后在本机浏览器打开三个域名：管理端能登录；发布一份问卷后，发布端打开 `/submit/<id>` 能提交。

## 看日志

```bash
tail -f /home/apps/edge-caddy/logs/lowcode-access.log
cd /home/apps/lowcode && docker compose logs -f --tail=100 lowcode-api
docker compose logs --tail=100 lowcode-web lowcode-release
```

边缘访问日志在容器里是 `/var/log/caddy/lowcode-access.log`，宿主机上的位置取决于 edge-caddy 挂载的日志目录（上面按 `/home/apps/edge-caddy/logs` 写）；以 `docker inspect edge-caddy --format '{{json .Mounts}}'` 为准。边缘返回 502 而 lowcode 容器都在跑时，先查 lowcode-web 是否还在 `uc-docker-net-shared` 上。

## 更新单个服务

只上传变化的包，例如只更新后端：

```bash
cd /home/apps/lowcode
docker tag lowcode-api:latest lowcode-api:previous
docker load -i lowcode-api.tar
docker compose up -d lowcode-api
```

有新的迁移 SQL 时，先在数据库执行再替换 lowcode-api。改了服务器 `.env` 时，`docker compose up -d <服务>` 会按新值重建容器；只 `docker restart` 不会重新读 `.env`。改了 `docker-compose.yml` 时连它一起上传。

## 退回上一个镜像

更新前那条 `docker tag … :previous` 留住了旧镜像。新版本有问题时：

```bash
cd /home/apps/lowcode
docker tag lowcode-api:previous lowcode-api:latest
docker compose up -d lowcode-api
```

web、release 同理，把 `lowcode-api` 换成对应镜像名。没打过 `:previous` 就只能用本机留着的旧 tar 重新 `docker load`。退回后端时，已执行的迁移不会自动回滚；迁移不向后兼容的，先在数据库处理再退。
