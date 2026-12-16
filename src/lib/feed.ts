import { toDayKey } from "./date-format";
import type { DiaryEntry } from "./diary";

const SITE_TIME_ZONE = "Asia/Shanghai";


const timeFormatter = new Intl.DateTimeFormat("zh-CN", {
  timeZone: SITE_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export type FeedItemType = "diary" | "note" | "article";

export type FeedFilter = "all" | "diary" | "note" | "article" | "photo";

const FEED_FILTERS: FeedFilter[] = ["all", "diary", "note", "article", "photo"];

/** 把 URL 里的 ?type= 归一成合法筛选值，非法值回落到全部 */
export function normalizeFeedFilter(value?: string | null): FeedFilter {
  return FEED_FILTERS.includes(value as FeedFilter) ? (value as FeedFilter) : "all";
}

export type FeedItem = {
  type: FeedItemType;
  id: string;
  /** YYYY-MM-DD */
  date: string;
  time: string;
  title: string;
  content: string;
  /** 文章列表用的纯文本摘要 */
  summary: string;
  tags: string[];
  photos: string[];
  mood: string;
  weather: string;
  sortKey: string;
};

function toLocalTime(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return timeFormatter.format(d);
}

/** 把 Markdown 正文压成一段纯文本，用于文章摘要 */
export function summarizeMarkdown(content: string, limit = 140) {
  const text = content
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > limit ? `${text.slice(0, limit)}…` : text;
}

export function diaryToFeedItem(entry: DiaryEntry): FeedItem {
  const time = toLocalTime(entry.createdAt);
  return {
    type: "diary",
    id: entry.id,
    date: toDayKey(entry.date) || toDayKey(entry.createdAt),
    time,
    title: entry.title,
    content: entry.content,
    summary: summarizeMarkdown(entry.content),
    tags: entry.tags,
    photos: entry.photos,
    mood: entry.mood,
    weather: entry.weather,
    sortKey: `${entry.date}T${time || "00:00"}`,
  };
}

export function noteToFeedItem(
  note: {
    id: string;
    title: string;
    content: string;
    tags: string[];
    entryDate?: string | null;
    createdAt: string;
  },
  type: "note" | "article" = "note"
): FeedItem {
  const date = toDayKey(note.entryDate || note.createdAt);
  const time = toLocalTime(note.createdAt);
  return {
    type,
    id: note.id,
    date,
    time,
    title: note.title,
    content: note.content,
    summary: summarizeMarkdown(note.content),
    tags: note.tags,
    photos: [],
    mood: "",
    weather: "",
    sortKey: `${date}T${time || "00:00"}`,
  };
}

export function sortFeedItems(items: FeedItem[]) {
  return [...items].sort((a, b) => b.sortKey.localeCompare(a.sortKey));
}
