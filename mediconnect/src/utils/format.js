/** 日期 → 中文格式（2025/1/15 14:30:22） */
export function formatDateTime(v) {
  if (!v) return '';
  return new Date(v).toLocaleString('zh-CN');
}

/** 日期 → 短格式（01/15 14:30），用于聊天记录 */
export function formatShortDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}

/** ISO 日期 → YYYY-MM-DD */
export function toDateStr(v) {
  if (!v) return '';
  try {
    return new Date(v).toISOString().split('T')[0];
  } catch {
    return '';
  }
}

/** ISO 时间戳 → 去 T 格式（2025-01-15 14:30:22） */
export function formatTimestamp(v) {
  if (!v) return '';
  return v.replace('T', ' ').slice(0, 19);
}

/** 计算截止日期，支持数字天数、'3M'(月)、'1Y'(年) */
export function getCutoffDate(range) {
  const d = new Date();
  if (typeof range === 'string' && range.endsWith('Y')) {
    d.setFullYear(d.getFullYear() - parseInt(range, 10));
  } else if (typeof range === 'string' && range.endsWith('M')) {
    d.setMonth(d.getMonth() - parseInt(range, 10));
  } else {
    d.setDate(d.getDate() - Number(range));
  }
  return d.toISOString().split('T')[0];
}
