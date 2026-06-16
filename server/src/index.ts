import 'dotenv/config';
import { loadConfig, getConfig } from './config.js';

loadConfig();

import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { prisma } from './db.js';
import { resolveAuthingSub } from './auth.js';
import { toClientDream } from './mapper.js';
import { exchangeAuthorizationCode } from './oidcToken.js';

type AppEnv = {
  Variables: { user: { id: string; authingSub: string; createdAt: Date } };
};

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dataDir = path.join(rootDir, 'data');
const coversDir = path.join(dataDir, 'static', 'covers');

function publicBase() {
  return getConfig().publicBaseUrl;
}

function ensureDirs() {
  fs.mkdirSync(coversDir, { recursive: true });
}

ensureDirs();

async function ensureUser(authingSub: string) {
  let user = await prisma.user.findUnique({ where: { authingSub } });
  if (!user) {
    user = await prisma.user.create({
      data: { authingSub }
    });
    await prisma.wallet.create({
      data: { userId: user.id, balance: 0 }
    });
  } else {
    const w = await prisma.wallet.findUnique({ where: { userId: user.id } });
    if (!w) {
      await prisma.wallet.create({ data: { userId: user.id, balance: 0 } });
    }
  }
  return user;
}

function roundMoney(n: number) {
  return Math.round(n * 100) / 100;
}

const app = new Hono();

const corsMw = cors({
  origin: (origin) => {
    const list = getConfig().corsOrigins;
    if (!list?.length) return '*';
    if (!origin) return null;
    return list.includes(origin) ? origin : null;
  },
  allowHeaders: ['Authorization', 'Content-Type'],
  allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS']
});

app.use('*', corsMw);

app.get('/health', (c) => c.json({ ok: true }));

/** OIDC 授权码换 access_token（ body: { code, redirectUri } ），需配置 AUTHING_APP_ID / AUTHING_APP_SECRET */
app.post('/auth/oidc/token', async (c) => {
  const cfg = getConfig();
  if (!cfg.authingIssuer || !cfg.authingAppId || !cfg.authingAppSecret) {
    return c.json({ error: 'oidc_not_configured' }, 503);
  }
  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ error: 'invalid_json' }, 400);
  }
  const code = typeof body.code === 'string' ? body.code.trim() : '';
  const redirectUri = typeof body.redirectUri === 'string' ? body.redirectUri.trim() : '';
  if (!code || !redirectUri) {
    return c.json({ error: 'invalid_payload' }, 400);
  }
  try {
    const tokens = await exchangeAuthorizationCode({
      issuer: cfg.authingIssuer,
      clientId: cfg.authingAppId,
      clientSecret: cfg.authingAppSecret,
      code,
      redirectUri
    });
    return c.json({
      access_token: tokens.access_token,
      expires_in: tokens.expires_in,
      token_type: tokens.token_type || 'Bearer'
    });
  } catch (e) {
    console.warn('oidc exchange failed', e);
    return c.json({ error: 'token_exchange_failed' }, 400);
  }
});

app.use('/static/*', serveStatic({ root: dataDir }));

const api = new Hono<AppEnv>();

api.use('*', async (c, next) => {
  const sub = await resolveAuthingSub(c.req.header('Authorization'));
  if (!sub) {
    return c.json({ error: 'unauthorized' }, 401);
  }
  const user = await ensureUser(sub);
  c.set('user', user);
  await next();
});

api.get('/me', (c) => {
  const user = c.get('user');
  return c.json({ authingSub: user.authingSub, userId: user.id });
});

api.get('/dreams', async (c) => {
  const user = c.get('user');
  const rows = await prisma.dream.findMany({
    where: { userId: user.id },
    include: { transactions: true },
    orderBy: { createdAt: 'desc' }
  });
  return c.json({ dreams: rows.map(toClientDream) });
});

api.post('/dreams', async (c) => {
  const user = c.get('user');
  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ error: 'invalid_json' }, 400);
  }
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const totalPrice = Number(body.totalPrice);
  const mode = body.mode === 'strict' ? 'strict' : 'sacrifice';
  const walletScope = 'main';
  const coverImage = typeof body.coverImage === 'string' ? body.coverImage.trim() || null : null;
  if (!title || !Number.isFinite(totalPrice) || totalPrice <= 0) {
    return c.json({ error: 'invalid_payload' }, 400);
  }
  const created = await prisma.dream.create({
    data: {
      userId: user.id,
      title,
      totalPrice: roundMoney(totalPrice),
      mode,
      walletScope,
      coverImage,
      realTah: 0,
      mindTah: 0,
      isFinished: false
    },
    include: { transactions: true }
  });
  return c.json({ dream: toClientDream(created) });
});

api.post('/dreams/:id/transactions', async (c) => {
  const user = c.get('user');
  const dreamId = c.req.param('id');
  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ error: 'invalid_json' }, 400);
  }
  const type = body.type === 'real' ? 'real' : 'mind';
  const amount = roundMoney(Number(body.amount));
  const note = typeof body.note === 'string' ? body.note : '';
  if (!Number.isFinite(amount) || amount <= 0) {
    return c.json({ error: 'invalid_amount' }, 400);
  }

  try {
    const dream = await prisma.$transaction(async (tx) => {
      const d = await tx.dream.findFirst({ where: { id: dreamId, userId: user.id } });
      if (!d || d.isFinished) throw new Error('not_found');
      if (type === 'real') throw new Error('forbidden_real');

      const nextMind = roundMoney(d.mindTah + amount);
      await tx.transaction.create({
        data: {
          dreamId,
          type: 'mind',
          amount,
          note: note || '心力'
        }
      });

      const updated = await tx.dream.update({
        where: { id: dreamId },
        data: { realTah: d.realTah, mindTah: nextMind },
        include: { transactions: true }
      });

      return updated;
    });
    return c.json({ dream: toClientDream(dream) });
  } catch (e) {
    const msg = e instanceof Error ? e.message : '';
    if (msg === 'not_found') return c.json({ error: 'not_found' }, 404);
    if (msg === 'forbidden_real') return c.json({ error: 'forbidden_real' }, 400);
    if (msg === 'real_over_cap') return c.json({ error: 'real_over_cap' }, 400);
    throw e;
  }
});

api.post('/dreams/:id/allocate-from-main', async (c) => {
  const user = c.get('user');
  const dreamId = c.req.param('id');
  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ error: 'invalid_json' }, 400);
  }
  const amount = roundMoney(Number(body.amount));
  if (!Number.isFinite(amount) || amount <= 0) {
    return c.json({ error: 'invalid_amount' }, 400);
  }

  try {
    const dream = await prisma.$transaction(async (tx) => {
      const d = await tx.dream.findFirst({ where: { id: dreamId, userId: user.id } });
      if (!d || d.isFinished) throw new Error('not_found');

      const w = await tx.wallet.findUnique({ where: { userId: user.id } });
      if (!w || w.balance < amount) throw new Error('insufficient');
      const nextReal = roundMoney(d.realTah + amount);
      if (nextReal > d.totalPrice + 1e-6) throw new Error('real_over_cap');

      await tx.wallet.update({
        where: { userId: user.id },
        data: { balance: roundMoney(w.balance - amount) }
      });
      await tx.transaction.create({
        data: {
          dreamId,
          type: 'real',
          amount,
          note: '主钱包划入'
        }
      });
      const updated = await tx.dream.update({
        where: { id: dreamId },
        data: { realTah: nextReal },
        include: { transactions: true }
      });
      return updated;
    });
    const wallet = await prisma.wallet.findUnique({ where: { userId: user.id } });
    return c.json({ dream: toClientDream(dream), walletBalance: wallet ? roundMoney(wallet.balance) : 0 });
  } catch (e) {
    const msg = e instanceof Error ? e.message : '';
    if (msg === 'not_found') return c.json({ error: 'not_found' }, 404);
    if (msg === 'insufficient') return c.json({ error: 'insufficient' }, 400);
    if (msg === 'real_over_cap') return c.json({ error: 'real_over_cap' }, 400);
    throw e;
  }
});

api.post('/dreams/:id/finish', async (c) => {
  const user = c.get('user');
  const dreamId = c.req.param('id');
  const d = await prisma.dream.findFirst({ where: { id: dreamId, userId: user.id } });
  if (!d) return c.json({ error: 'not_found' }, 404);
  const updated = await prisma.dream.update({
    where: { id: dreamId },
    data: { isFinished: true, finishedAt: new Date() },
    include: { transactions: true }
  });
  return c.json({ dream: toClientDream(updated) });
});

api.delete('/dreams/:id', async (c) => {
  const user = c.get('user');
  const dreamId = c.req.param('id');
  const n = await prisma.dream.deleteMany({ where: { id: dreamId, userId: user.id } });
  if (n.count === 0) return c.json({ error: 'not_found' }, 404);
  return c.json({ ok: true });
});

api.get('/wallet', async (c) => {
  const user = c.get('user');
  const w = await prisma.wallet.findUnique({ where: { userId: user.id } });
  return c.json({ balance: w ? roundMoney(w.balance) : 0 });
});

api.post('/wallet/top-up', async (c) => {
  const user = c.get('user');
  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ error: 'invalid_json' }, 400);
  }
  const amount = roundMoney(Number(body.amount));
  if (!Number.isFinite(amount) || amount <= 0) {
    return c.json({ error: 'invalid_amount' }, 400);
  }
  const w = await prisma.wallet.update({
    where: { userId: user.id },
    data: { balance: { increment: amount } }
  });
  return c.json({ balance: roundMoney(w.balance) });
});

api.get('/uploads/cover/policy', (c) => {
  if (process.env.OSS_BUCKET?.trim()) {
    return c.json({
      mode: 'oss',
      message: 'OSS presign not implemented; configure PUBLIC_BASE_URL and use direct upload for now.'
    });
  }
  const base = publicBase();
  return c.json({
    mode: 'direct',
    uploadUrl: `${base}/api/uploads/cover`
  });
});

const uploadApi = new Hono();

uploadApi.post('/cover', async (c) => {
  const sub = await resolveAuthingSub(c.req.header('Authorization'));
  if (!sub) {
    return c.json({ error: 'unauthorized' }, 401);
  }
  await ensureUser(sub);

  const body = await c.req.parseBody();
  const file = body['file'];
  if (!(file instanceof File)) {
    return c.json({ error: 'file_required' }, 400);
  }
  const buf = Buffer.from(await file.arrayBuffer());
  if (!buf.length) return c.json({ error: 'empty' }, 400);
  if (buf.length > 5 * 1024 * 1024) {
    return c.json({ error: 'too_large' }, 400);
  }
  ensureDirs();
  const ext = path.extname(file.name || '') || '.jpg';
  const name = `${randomUUID()}${ext}`;
  const dest = path.join(coversDir, name);
  fs.writeFileSync(dest, buf);
  const url = `${publicBase()}/static/covers/${name}`;
  return c.json({ url });
});

app.route('/api', api);
app.route('/api/uploads', uploadApi);

const port = getConfig().port;

serve({ fetch: app.fetch, port }, (info) => {
  console.log(
    `mindoney-server listening on ${info.port} (${getConfig().nodeEnv}; db=postgresql)`
  );
});
