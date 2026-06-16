import { getApiBase, apiRequest } from '@/api/http';
import { ACCESS_TOKEN_KEY } from '@/stores/auth';

export function isLocalCoverPath(src: string): boolean {
  const s = src.trim();
  if (!s) return false;
  if (/^https?:\/\//i.test(s)) return false;
  return true;
}

/**
 * 已登录且配置了 API 时：将本地临时路径上传到服务端（或后续 OSS），返回可持久化的 URL。
 */
export async function uploadDreamCoverIfNeeded(localPath: string): Promise<string> {
  const base = getApiBase();
  if (!base || !isLocalCoverPath(localPath)) {
    return localPath;
  }

  const policy = await apiRequest<{ mode: string; uploadUrl?: string }>(
    '/api/uploads/cover/policy',
    { method: 'GET' }
  );

  if (policy.mode !== 'direct' || !policy.uploadUrl) {
    throw new Error('upload_policy_unsupported');
  }
  const uploadUrl = policy.uploadUrl;

  let token = '';
  try {
    token = (uni.getStorageSync(ACCESS_TOKEN_KEY) as string) || '';
  } catch {
    token = '';
  }

  return new Promise((resolve, reject) => {
    uni.uploadFile({
      url: uploadUrl,
      filePath: localPath,
      name: 'file',
      header: token ? { Authorization: `Bearer ${token}` } : {},
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            const data = JSON.parse(res.data as string) as { url?: string };
            if (data.url) resolve(data.url);
            else reject(new Error('upload_no_url'));
          } catch {
            reject(new Error('upload_bad_response'));
          }
        } else {
          reject(new Error(`upload_${res.statusCode}`));
        }
      },
      fail: (e) => reject(e)
    });
  });
}
