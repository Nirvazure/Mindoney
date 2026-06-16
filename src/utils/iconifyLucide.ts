/** Iconify API · Lucide 集合 — 与各端 `<image src>` 行为一致 */

const ICONIFY_BASE = 'https://api.iconify.design';

/** 现实轨图标描边，须与 `src/theme/palette.css` 中 --color-accent-real（去掉 #）保持一致 */
const PALETTE_REAL_ICON_HEX = '1a1c1e';

/**
 * @param name Lucide 图标名（不含 `lucide:` 前缀）
 * @param colorHex 描边色，不要带 `#`，默认与 UI 主字色一致
 */
export function lucideIconUrl(name: string, colorHex = '1a1c1e'): string {
  const hex = colorHex.replace(/^#/, '');
  return `${ICONIFY_BASE}/lucide:${name}.svg?color=%23${hex}`;
}

/** 较大尺寸 Lucide（默认封面、空态插画等），与 `<image>` 用法一致，不经本地 SVG */
export function lucideIconUrlLarge(name: string, colorHex = '1a1c1e', size = 400): string {
  const hex = colorHex.replace(/^#/, '');
  return `${ICONIFY_BASE}/lucide:${name}.svg?color=%23${hex}&width=${size}&height=${size}`;
}

/** 观念/底栏反色等；现实描边见 PALETTE_REAL_ICON_HEX */
export const ICON_HEX = {
  mind: 'b0f247',
  real: PALETTE_REAL_ICON_HEX,
  ink: '1a1c1e',
  onAccent: 'ffffff'
} as const;

/** 与原先本地 svg 语义对齐的快捷名 */
export const LUCIDE = {
  txMind: 'sprout',
  txReal: 'wallet',
  emptySeedling: 'sprout',
  feather: 'feather',
  star: 'star',
  coins: 'coins',
  brain: 'brain',
  navLedger: 'notebook-text',
  navDreams: 'target',
  navWallet: 'circle-user'
} as const;
