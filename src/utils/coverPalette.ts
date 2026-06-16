/** 从封面图采样主色，用于 Hero 蒙层动态渐变（H5 / 带 WebView 的 App 可尝试；失败则回退默认样式） */

export type CoverRgb = { r: number; g: number; b: number };

/**
 * 生成「顶轻底重」的叠色渐变：上部保透亮图，下部压暗并混入封面主色，提升白字可读性。
 */
export function buildHeroScrimGradient(rgb: CoverRgb): string {
  const { r, g, b } = rgb;
  const dr = Math.round(r * 0.22);
  const dg = Math.round(g * 0.22);
  const db = Math.round(b * 0.22);
  return [
    'linear-gradient(',
    '180deg,',
    'rgba(0,0,0,0.18) 0%,',
    'rgba(0,0,0,0.38) 42%,',
    `rgba(${dr},${dg},${db},0.88) 100%`,
    ')'
  ].join('');
}

function averageRgbFromImageData(data: Uint8ClampedArray, sampleW: number, sampleH: number): CoverRgb | null {
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  const rowStride = sampleW * 4;
  for (let y = 0; y < sampleH; y++) {
    const row = y * rowStride;
    for (let x = 0; x < sampleW; x++) {
      const i = row + x * 4;
      const a = data[i + 3];
      if (a < 24) continue;
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
      n++;
    }
  }
  if (n < 8) return null;
  return {
    r: Math.round(r / n),
    g: Math.round(g / n),
    b: Math.round(b / n)
  };
}

/**
 * 异步采样封面主色。依赖浏览器 `Image` + `canvas`；非浏览器环境返回 null。
 */
export function extractCoverRgb(src: string): Promise<CoverRgb | null> {
  if (!src || typeof Image === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    const img = new Image();
    const done = (rgb: CoverRgb | null) => {
      resolve(rgb);
    };

    const run = () => {
      try {
        const sample = 48;
        const canvas = document.createElement('canvas');
        canvas.width = sample;
        canvas.height = sample;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          done(null);
          return;
        }
        ctx.drawImage(img, 0, 0, sample, sample);
        const imageData = ctx.getImageData(0, 0, sample, sample);
        const rgb = averageRgbFromImageData(imageData.data, sample, sample);
        done(rgb);
      } catch {
        done(null);
      }
    };

    img.onload = () => run();
    img.onerror = () => done(null);

    if (/^https?:\/\//i.test(src)) {
      img.crossOrigin = 'anonymous';
    }

    img.src = src;
  });
}
