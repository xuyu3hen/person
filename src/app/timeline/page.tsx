import type { Metadata } from "next";

import { Footer } from "@/components/Footer";
import { TimelineFeed } from "@/components/TimelineFeed";
import { TopNav } from "@/components/TopNav";
import { ensureSchema, getSql } from "@/lib/db";
import type { DiaryEntry } from "@/lib/diary";
import {
  diaryToFeedItem,
  normalizeFeedFilter,
  noteToFeedItem,
  sortFeedItems,
  type FeedItem,
} from "@/lib/feed";
import { getSiteContentSafe } from "@/lib/site-content";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "时间流",
  description: "日记、笔记与文章的时间流，按天倒序汇在一处。",
};

type PageProps = {
  searchParams: Promise<{ type?: string | string[] }>;
};

export default async function TimelinePage({ searchParams }: PageProps) {
  const params = await searchParams;
  const initialType = normalizeFeedFilter(
    Array.isArray(params.type) ? params.type[0] : params.type
  );
  const siteContent = (await getSiteContentSafe()).content;

  let items: FeedItem[] = [];
  try {
    await ensureSchema();
    const sql = getSql();
    const [diaryResult, noteResult] = await Promise.all([
      sql`
        SELECT id, to_char(date, 'YYYY-MM-DD') AS date, title, content, mood, weather, tags, photos, created_at, updated_at
        FROM journal_diary
        ORDER BY date DESC;
      `,
      sql`
        SELECT id, title, content, tags,
          COALESCE(to_char(entry_date, 'YYYY-MM-DD'), to_char(created_at AT TIME ZONE 'Asia/Shanghai', 'YYYY-MM-DD')) AS entry_date,
          created_at
        FROM journal_notes
        WHERE visibility = 'public'
        ORDER BY created_at DESC;
      `,
    ]);

    const diaryItems = diaryResult.rows.map((row) => {
      const r = row as Record<string, unknown>;
      const entry: DiaryEntry = {
        id: String(r.id),
        date: String(r.date).slice(0, 10),
        title: String(r.title),
        content: String(r.content),
        mood: r.mood ? String(r.mood) : "",
        weather: r.weather ? String(r.weather) : "",
        tags: Array.isArray(r.tags) ? (r.tags as string[]) : [],
        photos: Array.isArray(r.photos) ? (r.photos as string[]) : [],
        createdAt: String(r.created_at),
        updatedAt: String(r.updated_at),
      };
      return diaryToFeedItem(entry);
    });

    const noteItems = noteResult.rows.map((row) => {
      const r = row as Record<string, unknown>;
      return noteToFeedItem(
        {
          id: String(r.id),
          title: String(r.title),
          content: String(r.content),
          tags: Array.isArray(r.tags) ? (r.tags as string[]) : [],
          entryDate: r.entry_date ? String(r.entry_date) : null,
          createdAt: String(r.created_at),
        },
        "article"
      );
    });

    items = sortFeedItems([...diaryItems, ...noteItems]);
  } catch {
    items = [];
  }

  return (
    <div className="appShell flex min-h-[100svh] flex-col">
      <TopNav siteContent={siteContent} />
      <main className="flex-1">
        <TimelineFeed
          items={items}
          authorName={siteContent.profile.name}
          initialType={initialType}
        />
      </main>
      <Footer siteContent={siteContent} />
    </div>
  );
}
