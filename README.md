# Mindoney

**Mindoney**（Mind + Money）是一套把「习惯 / 心力」与「真实存钱」合在一起的习惯养成与储蓄应用思路。客户端为 **uni-app（Vue 3 + Vite + TypeScript）**；可 **纯本地**（`uni.setStorageSync`）或 **连接自建 API**（**PostgreSQL + Authing OIDC**）。报告文案由本地模板随机拼装（无外部 AI API）。

## 快速：本地 + 云端一体化开发

| 步骤 | 说明 |
|------|------|
| 1. 数据库 | `cd server && docker compose up -d`，复制 `server/.env.example` → `server/.env`，按需改 `DATABASE_URL` |
| 2. 迁移与 API | `cd server && npx prisma migrate deploy && npm run dev`（默认 `8787`） |
| 3. 前端 | 根目录复制 `.env.example` → `.env`，配置 `VITE_API_BASE_URL`；若走 Authing，再填 `VITE_AUTHING_*`（详见 `server/README.md`） |
| 4. H5 | `npm run dev:h5`，在应用内「我的 → 同步」进入登录页 |

生产环境、Authing 回调 URL、CORS、换票接口等 **均以 `server/README.md` 为准**。

## 产品机制（已实现）

- **许愿 / 新建梦想**：名称、目标金额、模式选择。
- **双轨数值**：`realTah`（现实 / 金钱）与 `mindTah`（观念 / 心力），流水记在每条梦想内的 `transactions` 数组中。
- **两种模式**
  - **代价模式**（`sacrifice`）：`realTah + mindTah >= totalPrice` 时可点亮完成。
  - **严格模式**（`strict`）：`realTah >= totalPrice` 且 `mindTah >= totalPrice` 时可点亮完成。
- **点亮 / 归档**：达标后点击「点亮」→ 调用 `generateDreamReport` 生成本地「织梦者」风格文案 → 标记 `isFinished`，随后在「我的」中进入归档详情页。

首次无数据且仅本地模式时，会写入一条可编辑的示例梦想（含示例流水与网络头图）。登录云端后数据以服务端为准同步。

## 技术栈

| 层级 | 选型 |
|------|------|
| 框架 | uni-app，Vue 3 Composition API + `<script setup>` |
| 构建 | Vite 5 |
| 状态 | Pinia；未登录优先本地 `uni.setStorageSync`，登录后梦想/钱包可与 API 同步（`src/stores/dream.ts`、`src/stores/wallet.ts`） |
| 服务端 | Node（Hono）、Prisma、PostgreSQL；JWT（Authing JWKS + 可选开发换票） |
| 样式 | 全局 CSS 变量（`App.vue`）+ 各页 `scoped`；**UnoCSS**（`uno.config.ts` + `vite.config.ts`） |
| 字体 | Google Fonts（Outfit / Manrope），见 `App.vue` |
| 图标 | `@/utils/iconifyLucide`（Iconify 上 Lucide 的 SVG URL） |
| 类型检查 | 前端 `npm run type-check`；服务端 `cd server && npx tsc --noEmit` |

## 环境要求与命令

- Node.js 16+
- npm 或 pnpm

```bash
npm install
# 若 Pinia 等与 uni 套件产生 peer 依赖冲突，可尝试：
npm install --legacy-peer-deps
```

**H5 开发**

```bash
npm run dev:h5
```

**API（另开终端）**

```bash
npm run server:install   # 首次
npm run server:dev
```

其他多端脚本见 `package.json`（如 `dev:mp-weixin` 等）。

## 页面与路由（`src/pages.json`）

| 路由 | 说明 |
|------|------|
| `pages/index/index` | **记账**：当前选中进行中的梦想；双轨进度环、流水列表、底部导航、FAB 打开数字键盘；达标后「点亮」弹出报告层。支持 `?id=` 与 `?open=mind` / `?open=real`。 |
| `pages/profile/profile` | **我的**：进行中 / 归档；封面叠层卡展示 **¥已攒/¥目标**；跳转记账或归档详情；同步入口通往登录配置。 |
| `pages/login/login` | **登录与同步**：API 根、Authing 登录（H5）、或开发用 `dev:` 手动令牌。 |
| `pages/login/callback` | **OIDC 回调**：用授权码换 `access_token` 后 `reLaunch` 回「我的」。 |
| `pages/create/create` | **许愿**：新建梦想表单。 |
| `pages/detail/detail` | **归档详情**（仅 `isFinished`）：头图、汇总与流水（进行中的梦想会被重定向回记账页）。 |

## 目录与核心文件

- `server/` — HTTP API、Prisma、`POST /auth/oidc/token`、静态封面上传；详见 `server/README.md`
- `src/stores/dream.ts`、`src/stores/wallet.ts` — 本地与云端合并逻辑
- `src/stores/auth.ts` — Access token 持久化
- `src/api/http.ts`、`src/api/dreamsApi.ts`、`src/api/walletApi.ts` — 请求与换票
- `src/types/dream.ts` — `Dream`、`Transaction`、`DreamMode` 等
- `src/utils/mockAI.ts` — `generateDreamReport`
- `src/utils/cover.ts`、`src/utils/oidcRedirect.ts` — 头图与 OIDC 回调地址
- `src/components/` — `BaseCard`、`BottomNav`、`DreamSelectSheet`、`DualProgressRings`、`GlassButton`、`NumericKeypad`、`SwipeRevealRow`

## 设计稿与规则提示

若将 `.cursor/rules` 或团队约定与代码对齐：全局规则里曾写「尽量避免复杂 UI 库」，而当前已使用 UnoCSS 与较多自定义组件；以本 README 与代码为准进行协作即可。

## 相关文档

- `TODO.md` — 已知缺口与后续事项
- `server/README.md` — 数据库、Authing、CORS、迁移与 Windows Prisma 说明
