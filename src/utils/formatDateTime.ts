/** 本地墙钟格式化，避免出现 GMT/时区英文后缀 */

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** YYYY-MM-DD */
export function formatDateOnly(ms: number): string {
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '—';
  const y = d.getFullYear();
  const m = pad2(d.getMonth() + 1);
  const day = pad2(d.getDate());
  return `${y}-${m}-${day}`;
}

/** YYYY-MM-DD HH:mm（24h） */
export function formatTxDateTime(ms: number): string {
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '—';
  const date = formatDateOnly(ms);
  const hh = pad2(d.getHours());
  const mm = pad2(d.getMinutes());
  return `${date} ${hh}:${mm}`;
}
