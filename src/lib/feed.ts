import type { DiaryEntry } from "./diary";

const SITE_TIME_ZONE = "Asia/Shanghai";

const dateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: SITE_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const timeFormatter = new Intl.DateTimeFormat("zh-CN", {
  timeZone: SITE_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export type FeedItem = {
  type: "diary" | "note";
  id: string;
  /** YYYY-MM-DD */
  date: string;
  time: string;
  title: string;
  content: string;
  tags: string[];
  photos: string[];
  mood: string;
  weather: string;
  sortKey: string;
};

function toLocalDate(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return dateFormatter.format(d);
}

function toLocalTime(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return timeFormatter.format(d);
}

export function diaryToFeedItem(entry: DiaryEntry): FeedItem {
  const time = toLocalTime(entry.createdAt);
  return {
    type: "diary",
    id: entry.id,
    date: entry.date,
    time,
    title: entry.title,
    content: entry.content,
    tags: entry.tags,
    photos: entry.photos,
    mood: entry.mood,
    weather: entry.weather,
    sortKey: `${entry.date}T${time || "00:00"}`,
  };
}

export function noteToFeedItem(note: {
  id: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: string;
}): FeedItem {
  const date = toLocalDate(note.createdAt);
  const time = toLocalTime(note.createdAt);
  return {
    type: "note",
    id: note.id,
    date,
    time,
    title: note.title,
    content: note.content,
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
