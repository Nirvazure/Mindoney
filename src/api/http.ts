type TokenGetter = () => string | null;

const API_BASE_OVERRIDE_KEY = 'mindoney_api_base_override_v1';

let tokenGetter: TokenGetter = () => null;

export function registerApiTokenGetter(fn: TokenGetter) {
  tokenGetter = fn;
}

function normalizeApiBase(raw: string): string {
  return raw.trim().replace(/\/$/, '');
}

/** 仅构建时 .env，不含本机覆盖 */
export function getEnvApiBase(): string {
  const raw = import.meta.env.VITE_API_BASE_URL;
  return typeof raw === 'string' ? normalizeApiBase(raw) : '';
}

/** 优先使用应用内保存的地址，便于不改包体即可换服务端 */
export function getApiBase(): string {
  try {
    const o = uni.getStorageSync(API_BASE_OVERRIDE_KEY) as string | null;
    if (typeof o === 'string' && normalizeApiBase(o)) return normalizeApiBase(o);
  } catch {
    /* ignore */
  }
  return getEnvApiBase();
}

export function setApiBaseOverride(url: string | null | undefined): void {
  try {
    const n = url != null && String(url).trim() ? normalizeApiBase(String(url)) : '';
    if (!n) {
      uni.removeStorageSync(API_BASE_OVERRIDE_KEY);
      return;
    }
    uni.setStorageSync(API_BASE_OVERRIDE_KEY, n);
  } catch {
    /* ignore */
  }
}

function bearer(): string | null {
  const t = tokenGetter();
  return t || null;
}

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

type OidcTokenResponse = {
  access_token: string;
  expires_in?: number;
  token_type?: string;
};

/** 授权码换 token（无 Bearer；须与 redirectUri 和浏览器跳转时一致） */
export function exchangeOidcToken(code: string, redirectUri: string): Promise<OidcTokenResponse> {
  return apiRequest<OidcTokenResponse>('/auth/oidc/token', {
    method: 'POST',
    data: { code, redirectUri },
    skipAuth: true
  });
}

export function apiRequest<T>(
  path: string,
  opts: { method?: Method; data?: unknown; skipAuth?: boolean } = {}
): Promise<T> {
  const base = getApiBase();
  if (!base) {
    return Promise.reject(new Error('missing_api_base'));
  }
  const method = opts.method || 'GET';
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  const token = opts.skipAuth ? null : bearer();
  if (token) headers.Authorization = `Bearer ${token}`;

  return new Promise((resolve, reject) => {
    uni.request({
      url: `${base}${path.startsWith('/') ? path : `/${path}`}`,
      method: method as UniNamespace.RequestOptions['method'],
      data: opts.data as Record<string, unknown> | undefined,
      header: headers,
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data as T);
        } else {
          reject(
            Object.assign(new Error(`http_${res.statusCode}`), {
              statusCode: res.statusCode,
              data: res.data
            })
          );
        }
      },
      fail: (err) => reject(err)
    });
  });
}
