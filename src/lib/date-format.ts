const SITE_TIME_ZONE = "Asia/Shanghai";

/**
 * 把各种来源的日期（ISO 字符串、Date、可被 Date 解析的字符串）归一为 YYYY-MM-DD。
 * 解析失败返回空串，调用方据此显示占位，绝不再出现 NaN。
 */
export function toDayKey(value: unknown): string {
  if (typeof value === "string") {
    const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  }
  const date =
    value instanceof Date ? value : typeof value === "string" ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: SITE_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  return parts;
}

/** 统一的日期展示格式：2026.09.30 */
export function formatDay(value: unknown): string {
  const key = toDayKey(value);
  return key ? key.replace(/-/g, ".") : "";
}

/** 统一的月份展示格式：2026.09 */
export function formatMonth(value: unknown): string {
  const key = toDayKey(value);
  return key ? key.slice(0, 7).replace(/-/g, ".") : "";
}

/** 时间展示：HH:mm，解析失败返回空串 */
export function formatTime(value: unknown): string {
  const date =
    value instanceof Date ? value : typeof value === "string" ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: SITE_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

/** 日期时间：2026.09.30 21:08 */
export function formatDayTime(value: unknown): string {
  const day = formatDay(value);
  const time = formatTime(value);
  if (!day) return "";
  return time ? `${day} ${time}` : day;
}

export { SITE_TIME_ZONE };
