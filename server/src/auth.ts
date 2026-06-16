import * as jose from 'jose';
import { getConfig } from './config.js';

function normalizeIssuer(raw: string) {
  return raw.replace(/\/$/, '');
}

export async function resolveAuthingSub(authorization: string | undefined): Promise<string | null> {
  if (!authorization?.startsWith('Bearer ')) return null;
  const token = authorization.slice(7).trim();
  if (!token) return null;

  const cfg = getConfig();
  if (cfg.devAuthBypass && token.startsWith('dev:')) {
    return token.slice(4) || 'dev-user';
  }

  const issuerRaw = cfg.authingIssuer?.trim();
  if (!issuerRaw) return null;

  const issuer = normalizeIssuer(issuerRaw);
  const jwksUrl = new URL('.well-known/jwks.json', `${issuer}/`);

  const JWKS = jose.createRemoteJWKSet(jwksUrl);
  const verifyOpts: jose.JWTVerifyOptions = { issuer };
  const aud = cfg.authingAudience?.trim();
  if (aud) {
    verifyOpts.audience = aud.includes(',') ? aud.split(',').map((s) => s.trim()) : aud;
  }

  try {
    const { payload } = await jose.jwtVerify(token, JWKS, verifyOpts);
    const sub = payload.sub;
    return typeof sub === 'string' ? sub : null;
  } catch {
    return null;
  }
}
