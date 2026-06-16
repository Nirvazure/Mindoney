import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV: z.string().optional(),
  PORT: z.string().optional(),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  PUBLIC_BASE_URL: z.string().optional(),
  AUTHING_ISSUER: z.string().optional(),
  AUTHING_AUDIENCE: z.string().optional(),
  AUTHING_APP_ID: z.string().optional(),
  AUTHING_APP_SECRET: z.string().optional(),
  DEV_AUTH_BYPASS: z.string().optional(),
  /** 生产环境逗号分隔，如 https://app.example.com,https://www.example.com；留空则开发期允许 * */
  CORS_ORIGINS: z.string().optional()
});

export type AppConfig = {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
  publicBaseUrl: string;
  authingIssuer: string | undefined;
  authingAudience: string | undefined;
  authingAppId: string | undefined;
  authingAppSecret: string | undefined;
  devAuthBypass: boolean;
  corsOrigins: string[] | null;
};

let cached: AppConfig | null = null;

export function loadConfig(): AppConfig {
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error('[env] 校验失败', parsed.error.flatten().fieldErrors);
    process.exit(1);
  }

  const e = parsed.data;
  const nodeEnv = e.NODE_ENV || 'development';
  const isProd = nodeEnv === 'production';

  if (isProd) {
    if (e.DEV_AUTH_BYPASS === '1') {
      console.error('[env] 生产环境禁止 DEV_AUTH_BYPASS=1');
      process.exit(1);
    }
    if (!e.AUTHING_ISSUER?.trim()) {
      console.error('[env] 生产环境必须设置 AUTHING_ISSUER');
      process.exit(1);
    }
    if (!e.AUTHING_APP_ID?.trim() || !e.AUTHING_APP_SECRET?.trim()) {
      console.error('[env] 生产环境必须设置 AUTHING_APP_ID 与 AUTHING_APP_SECRET（用于 OIDC 换票）');
      process.exit(1);
    }
    if (!e.CORS_ORIGINS?.trim()) {
      console.error('[env] 生产环境请设置 CORS_ORIGINS（逗号分隔的前端源，勿用 *）');
      process.exit(1);
    }
  }

  const port = Number(e.PORT) || 8787;
  const publicBase = (e.PUBLIC_BASE_URL || `http://localhost:${port}`).replace(/\/$/, '');
  const corsRaw = e.CORS_ORIGINS?.trim();
  const corsOrigins = corsRaw
    ? corsRaw
        .split(',')
        .map((s) => s.trim().replace(/\/$/, ''))
        .filter(Boolean)
    : null;

  cached = {
    nodeEnv,
    port,
    databaseUrl: e.DATABASE_URL,
    publicBaseUrl: publicBase,
    authingIssuer: e.AUTHING_ISSUER?.trim() || undefined,
    authingAudience: e.AUTHING_AUDIENCE?.trim() || undefined,
    authingAppId: e.AUTHING_APP_ID?.trim() || undefined,
    authingAppSecret: e.AUTHING_APP_SECRET?.trim() || undefined,
    devAuthBypass: e.DEV_AUTH_BYPASS === '1',
    corsOrigins
  };

  return cached;
}

export function getConfig(): AppConfig {
  if (!cached) throw new Error('loadConfig() not called');
  return cached;
}
