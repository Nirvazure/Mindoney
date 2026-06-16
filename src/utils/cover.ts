import type { Dream } from '@/types/dream';
import { lucideIconUrlLarge, ICON_HEX } from '@/utils/iconifyLucide';

/** 无封面时：Iconify Lucide 大图占位（与项目其余图标同一套方案） */
const FALLBACK_ICONS = ['sparkles', 'target', 'gift', 'rocket', 'star'] as const;
const FALLBACK_HEX = [ICON_HEX.mind, ICON_HEX.ink, '7c9cff', 'f4a261', ICON_HEX.mind] as const;

/** 确定性封面：有 coverImage 用它，否则按 dream.id 轮转 Lucide 占位图 */
export function resolveCover(dream: Pick<Dream, 'id' | 'coverImage'> | null | undefined): string {
  if (dream?.coverImage) return dream.coverImage;
  let hash = 0;
  const id = dream?.id || '0';
  for (let i = 0; i < id.length; i++) {
    hash = (hash + id.charCodeAt(i) * (i + 1)) % 997;
  }
  const idx = hash % FALLBACK_ICONS.length;
  return lucideIconUrlLarge(FALLBACK_ICONS[idx], FALLBACK_HEX[idx], 400);
}
