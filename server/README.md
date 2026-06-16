# Mindoney API

生产级运行要求：**PostgreSQL**、**Authing OIDC**（或开发期 `DEV_AUTH_BYPASS=1`）、**生产环境配置 `CORS_ORIGINS`**。

## 本地开发

1. 启动数据库：

```bash
docker compose up -d
```

2. 复制环境变量并编辑：

```bash
cp .env.example .env
```

确保 `DATABASE_URL` 与 `docker-compose.yml` 中一致。

3. 安装依赖并迁移：

```bash
npm install
npx prisma migrate deploy
npm run dev
```

默认端口 `8787`。健康检查：`GET /health`。

## Authing 配置清单

1. Authing 控制台创建 **OIDC 标准应用**，记录 **Issuer**（形如 `https://xxx.authing.cn/oidc`）、**App ID**、**App Secret**。
2. **登录回调 URL** 与前端一致，例如 H5 开发：`http://localhost:5173/#/pages/login/callback`（若使用 `VITE_OIDC_REDIRECT_URI` 则与其逐字相同）。
3. 服务端 `.env`：`AUTHING_ISSUER`、`AUTHING_APP_ID`、`AUTHING_APP_SECRET`；生产必须 `NODE_ENV=production`、`DEV_AUTH_BYPASS=0`，并设置 `CORS_ORIGINS`。
4. 前端 `.env`：`VITE_API_BASE_URL`、`VITE_AUTHING_APP_ID`、`VITE_AUTHING_ISSUER`（与 Issuer 一致）。

登录流程：浏览器跳转 `{ISSUER}/auth?...`，回调后前端请求 **`POST /auth/oidc/token`**（同 API 根、无 Bearer），body：`{ "code", "redirectUri" }`，返回 `access_token` 再调用受保护 API。

## 生产部署

- 将 `DATABASE_URL` 改为托管 PostgreSQL。
- 设置 `PUBLIC_BASE_URL` 为公网 HTTPS API 根。
- **勿**在生产开启 `DEV_AUTH_BYPASS`。
- 封面上传未配置 OSS 时写入 `data/static/covers`，需持久化该目录或使用对象存储。

## Windows：`EPERM` / Prisma 生成

见仓库内历史说明：生成路径为 `src/generated/prisma`，若锁文件问题可按原 README 删除生成目录后 `npx prisma generate`。
