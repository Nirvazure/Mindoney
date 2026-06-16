/** 与 Authing 控制台「登录回调 URL」须完全一致 */

export function getOidcRedirectUri(): string {
  const fromEnv = import.meta.env.VITE_OIDC_REDIRECT_URI;
  if (typeof fromEnv === 'string' && fromEnv.trim()) {
    return fromEnv.trim().replace(/\/$/, '');
  }
  // #ifdef H5
  if (typeof window !== 'undefined' && typeof window.location?.origin === 'string') {
    const path = window.location.pathname || '/';
    return `${window.location.origin}${path}#/pages/login/callback`;
  }
  // #endif
  return '';
}
