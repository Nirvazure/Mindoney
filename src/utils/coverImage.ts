/**
 * 梦想封面：选图、体积校验、压缩（H5 / App 共用）。
 * H5 上 `getFileInfo` / `compressImage` 可能受限，失败时已降级为原路径或仅依赖 canvas 导出质量。
 */
import {
  COVER_COMPRESS_QUALITY,
  COVER_COMPRESS_QUALITY_FALLBACK,
  COVER_MAX_ORIGINAL_BYTES,
  COVER_TARGET_MAX_BYTES
} from '@/constants/dreamCover';

/** 统一各端图片路径，避免 App 临时路径在 <image> 中不显示 */
export function normalizeCoverDisplayPath(path: string): string {
  const p = (path || '').trim();
  if (!p) return '';
  if (/^(https?:|data:|blob:|file:|\/)/.test(p)) return p;

  try {
    const plusAny = (globalThis as any).plus;
    const convert = plusAny?.io?.convertLocalFileSystemURL;
    if (typeof convert === 'function') {
      const abs = convert(p) as string;
      if (abs) {
        if (/^file:/.test(abs) || /^https?:/.test(abs) || /^\//.test(abs)) return abs;
        return `file://${abs}`;
      }
    }
  } catch {
    /* ignore */
  }

  return p;
}

export async function getLocalFileSize(filePath: string): Promise<number> {
  try {
    const { size } = await uni.getFileInfo({ filePath });
    return size;
  } catch {
    return 0;
  }
}

/** 原图过大直接拒绝（若无法取得 size 则放行，便于 H5 blob 等场景） */
export function assertOriginalSizeOk(size: number): boolean {
  if (size <= 0) return true;
  if (size > COVER_MAX_ORIGINAL_BYTES) {
    uni.showToast({ title: '图片超过 8MB，请选较小的图', icon: 'none' });
    return false;
  }
  return true;
}

/** 进裁剪前可选压缩，减轻解码压力（不支持时静默跳过） */
export async function maybeCompressBeforeCrop(src: string): Promise<string> {
  const size = await getLocalFileSize(src);
  if (size > 0 && size < 2 * 1024 * 1024) return src;
  try {
    const res = await uni.compressImage({
      src,
      quality: COVER_COMPRESS_QUALITY
    });
    return res.tempFilePath || src;
  } catch {
    return src;
  }
}

/** 已是可长期展示或网络资源，无需再落盘 */
export function isPersistentCoverPath(path: string): boolean {
  const p = (path || '').trim();
  if (!p) return false;
  if (/^data:image\//i.test(p)) return true;
  if (/^https?:\/\//i.test(p)) return true;
  return false;
}

/** 将裁剪/临时路径转为可写入 JSON 并长期有效的 src（App：saveFile；H5：base64 data URL） */
export async function persistCoverImage(tempPath: string): Promise<string> {
  const normalized = normalizeCoverDisplayPath(tempPath.trim());
  if (!normalized) throw new Error('empty');
  if (isPersistentCoverPath(normalized)) return normalized;

  const { uniPlatform } = uni.getSystemInfoSync();

  if (uniPlatform === 'web') {
    const dataUrl = await h5ReadImageAsDataUrl(normalized);
    const approxBytes = Math.floor((dataUrl.length * 3) / 4);
    if (approxBytes > COVER_MAX_ORIGINAL_BYTES) {
      uni.showToast({ title: '封面过大，请换一张图', icon: 'none' });
      throw new Error('too big');
    }
    return dataUrl;
  }

  return new Promise((resolve, reject) => {
    uni.saveFile({
      tempFilePath: normalized,
      success: (res) => {
        resolve(normalizeCoverDisplayPath(res.savedFilePath));
      },
      fail: () => reject(new Error('saveFile'))
    });
  });
}

function h5ReadImageAsDataUrl(path: string): Promise<string> {
  return new Promise((resolve, reject) => {
    try {
      const fs = uni.getFileSystemManager();
      fs.readFile({
        filePath: path,
        encoding: 'base64',
        success: (r) => {
          const raw = r.data as unknown;
          let b64 = '';
          if (typeof raw === 'string') {
            b64 = raw;
          } else if (raw instanceof ArrayBuffer) {
            const bytes = new Uint8Array(raw);
            let bin = '';
            for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
            b64 = btoa(bin);
          }
          if (!b64) {
            reject(new Error('empty base64'));
            return;
          }
          resolve(`data:image/jpeg;base64,${b64}`);
        },
        fail: () => {
          fetch(path)
            .then((res) => {
              if (!res.ok) throw new Error('fetch');
              return res.blob();
            })
            .then(
              (blob) =>
                new Promise<string>((res, rej) => {
                  const reader = new FileReader();
                  reader.onloadend = () => res(reader.result as string);
                  reader.onerror = () => rej(new Error('readAsDataURL'));
                  reader.readAsDataURL(blob);
                })
            )
            .then(resolve)
            .catch(() => reject(new Error('h5 read')));
        }
      });
    } catch {
      fetch(path)
        .then((res) => {
          if (!res.ok) throw new Error('fetch');
          return res.blob();
        })
        .then(
          (blob) =>
            new Promise<string>((res, rej) => {
              const reader = new FileReader();
              reader.onloadend = () => res(reader.result as string);
              reader.onerror = () => rej(new Error('readAsDataURL'));
              reader.readAsDataURL(blob);
            })
        )
        .then(resolve)
        .catch(() => reject(new Error('h5 read')));
    }
  });
}

/** 裁剪导出后再压（H5 失败则沿用导出文件） */
export async function compressCroppedOutput(filePath: string): Promise<string> {
  let path = filePath;
  let size = await getLocalFileSize(path);
  const run = async (quality: number) => {
    const res = await uni.compressImage({ src: path, quality });
    return res.tempFilePath || path;
  };
  try {
    path = await run(COVER_COMPRESS_QUALITY);
    size = await getLocalFileSize(path);
    if (size > COVER_TARGET_MAX_BYTES || size === 0) {
      path = await run(COVER_COMPRESS_QUALITY_FALLBACK);
    }
  } catch {
    /* 保持 path */
  }
  return path;
}
