/** Authing OIDC：用授权码换 access_token（需应用密钥，仅服务端调用） */

export type TokenResponse = {
  access_token: string;
  expires_in?: number;
  token_type?: string;
  id_token?: string;
};

export async function exchangeAuthorizationCode(params: {
  issuer: string;
  clientId: string;
  clientSecret: string;
  code: string;
  redirectUri: string;
}): Promise<TokenResponse> {
  const issuer = params.issuer.replace(/\/$/, '');
  const tokenUrl = `${issuer}/token`;
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code: params.code,
    client_id: params.clientId,
    client_secret: params.clientSecret,
    redirect_uri: params.redirectUri
  });

  const res = await fetch(tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString()
  });

  const text = await res.text();
  if (!res.ok) {
    throw new Error(`oidc_token_failed_${res.status}: ${text.slice(0, 500)}`);
  }

  let data: unknown;
  try {
    data = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error('oidc_token_invalid_json');
  }

  const obj = data as Record<string, unknown>;
  const access =
    typeof obj.access_token === 'string'
      ? obj.access_token
      : typeof obj.accessToken === 'string'
        ? obj.accessToken
        : null;
  if (!access) {
    throw new Error('oidc_token_missing_access_token');
  }

  return {
    access_token: access,
    expires_in: typeof obj.expires_in === 'number' ? obj.expires_in : undefined,
    token_type: typeof obj.token_type === 'string' ? obj.token_type : undefined,
    id_token: typeof obj.id_token === 'string' ? obj.id_token : undefined
  };
}
