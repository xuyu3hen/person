export type DiaryEntry = {
  id: string;
  date: string;
  title: string;
  content: string;
  mood: string;
  weather: string;
  tags: string[];
  photos: string[];
  createdAt: string;
  updatedAt: string;
};

export const MAX_PHOTOS = 5;
export const MAX_PHOTO_SIZE = 5 * 1024 * 1024; // 5MB

export const MOODS: { value: string; emoji: string; label: string }[] = [
  { value: "happy", emoji: "😊", label: "开心" },
  { value: "sad", emoji: "😢", label: "难过" },
  { value: "productive", emoji: "⚡", label: "高效" },
  { value: "inspired", emoji: "💡", label: "灵感" },
  { value: "relaxed", emoji: "🌿", label: "放松" },
  { value: "accomplished", emoji: "🎯", label: "成就" },
  { value: "learning", emoji: "📚", label: "学习" },
  { value: "tired", emoji: "😴", label: "疲惫" },
  { value: "angry", emoji: "😡", label: "生气" },
  { value: "anxious", emoji: "😰", label: "焦虑" },
];

export const WEATHERS: { value: string; emoji: string; label: string }[] = [
  { value: "sunny", emoji: "☀️", label: "晴" },
  { value: "cloudy", emoji: "⛅", label: "多云" },
  { value: "rainy", emoji: "🌧", label: "雨" },
  { value: "stormy", emoji: "⛈", label: "雷雨" },
  { value: "snowy", emoji: "❄️", label: "雪" },
  { value: "windy", emoji: "🌬", label: "风" },
];

export function getMoodInfo(value: string) {
  return MOODS.find((m) => m.value === value);
}

export function getWeatherInfo(value: string) {
  return WEATHERS.find((w) => w.value === value);
}

export function todayYmd() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

function parseYmd(dateStr: string) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

/** 以「今天 / 昨天 / 12月14日 周日」的形式展示日记日期 */
export function formatDiaryDate(dateStr: string) {
  const target = parseYmd(dateStr);
  const today = parseYmd(todayYmd());
  const diffDays = Math.round(
    (target.getTime() - today.getTime()) / (24 * 60 * 60 * 1000)
  );
  const label = `${target.getMonth() + 1}月${target.getDate()}日`;
  if (diffDays === 0) return `今天 · ${WEEKDAYS[target.getDay()]}`;
  if (diffDays === -1) return `昨天 · ${WEEKDAYS[target.getDay()]}`;
  if (target.getFullYear() !== today.getFullYear()) {
    return `${target.getFullYear()}年${label} ${WEEKDAYS[target.getDay()]}`;
  }
  return `${label} ${WEEKDAYS[target.getDay()]}`;
}

export function formatDiaryTime(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function stripMarkdown(text: string) {
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^[>\-*+]\s+/gm, "")
    .replace(/[*_~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** 根据正文首行自动生成标题 */
export function autoTitle(content: string) {
  const firstLine = content
    .split(/\r?\n/)
    .map((line) => stripMarkdown(line))
    .find((line) => line.length > 0);
  if (!firstLine) return "";
  return firstLine.length > 30 ? `${firstLine.slice(0, 30)}…` : firstLine;
}

/** 根据正文自动生成摘要 */
export function autoSummary(content: string, maxLength = 96) {
  const plain = stripMarkdown(content);
  if (plain.length <= maxLength) return plain;
  return `${plain.slice(0, maxLength).trimEnd()}…`;
}

/** 正文字数（忽略空白字符） */
export function countChars(content: string) {
  return content.replace(/\s/g, "").length;
}

/** 按 400 字/分钟估算阅读时长 */
export function readingMinutes(content: string) {
  const chars = countChars(content);
  return Math.max(1, Math.ceil(chars / 400));
}

export function parseTags(value: string) {
  return Array.from(
    new Set(
      value
        .split(/[,，]/)
        .map((tag) => tag.trim())
        .filter(Boolean)
    )
  );
}

/** 从历史日记中统计高频标签 */
export function suggestTags(entries: DiaryEntry[], limit = 10) {
  const counter = new Map<string, number>();
  entries.forEach((entry) => {
    entry.tags.forEach((tag) => {
      counter.set(tag, (counter.get(tag) ?? 0) + 1);
    });
  });
  return Array.from(counter.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-CN"))
    .slice(0, limit)
    .map(([tag]) => tag);
}
