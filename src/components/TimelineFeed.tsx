"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

import { countChars, getMoodInfo, getWeatherInfo, readingMinutes } from "@/lib/diary";
import { formatDay, formatMonth, toDayKey } from "@/lib/date-format";
import type { FeedItem } from "@/lib/feed";

function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-[color:var(--text)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className="rounded-[3px] border border-[color:var(--border)] bg-[color:var(--surface)] px-1.5 py-0.5 font-mono text-[0.92em]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function FeedContent({ content }: { content: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      {content.split(/\r?\n/).map((line, i) => {
        const heading = line.match(/^(#{1,4})\s+(.*)$/);
        if (heading) {
          return (
            <div key={i} className="mt-1 text-[15px] font-semibold tracking-tight">
              {renderInline(heading[2])}
            </div>
          );
        }
        if (/^>\s?/.test(line)) {
          return (
            <div
              key={i}
              className="border-l border-[color:var(--border-strong)] pl-3 text-[color:var(--muted)]"
            >
              {renderInline(line.replace(/^>\s?/, ""))}
            </div>
          );
        }
        if (/^[-*+]\s+/.test(line)) {
          return (
            <div key={i} className="flex gap-2">
              <span className="mt-[1px] text-[color:var(--faint)]">–</span>
              <span>{renderInline(line.replace(/^[-*+]\s+/, ""))}</span>
            </div>
          );
        }
        if (!line.trim()) return <div key={i} className="h-1.5" />;
        return <div key={i}>{renderInline(line)}</div>;
      })}
    </div>
  );
}

function PhotoGrid({
  photos,
  onOpen,
}: {
  photos: string[];
  onOpen: (index: number) => void;
}) {
  if (!photos.length) return null;

  if (photos.length === 1) {
    return (
      <button
        type="button"
        className="mt-4 block w-full overflow-hidden rounded-[6px] border border-[color:var(--border)]"
        onClick={() => onOpen(0)}
      >
        <Image
          src={photos[0]}
          alt="照片"
          width={1200}
          height={800}
          unoptimized
          className="max-h-[420px] w-full object-cover"
        />
      </button>
    );
  }

  return (
    <div
      className={`mt-4 grid gap-2 ${
        photos.length === 2 ? "grid-cols-2" : "grid-cols-3"
      }`}
    >
      {photos.map((url, i) => (
        <button
          key={url}
          type="button"
          className="relative aspect-square overflow-hidden rounded-[6px] border border-[color:var(--border)]"
          onClick={() => onOpen(i)}
        >
          <Image
            src={url}
            alt={`照片 ${i + 1}`}
            width={600}
            height={600}
            unoptimized
            className="h-full w-full object-cover"
          />
        </button>
      ))}
    </div>
  );
}

function FeedCard({
  item,
  authorName,
  onOpenPhoto,
}: {
  item: FeedItem;
  authorName: string;
  onOpenPhoto: (photos: string[], index: number) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const moodInfo = getMoodInfo(item.mood);
  const weatherInfo = getWeatherInfo(item.weather);
  const collapsible = countChars(item.content) > 160;
  const isDiary = item.type === "diary";

  return (
    <article className="border-t border-[color:var(--border)] py-6 first:border-t-0 first:pt-0">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <span className="text-[12.5px] font-medium text-[color:var(--text)]">
          {authorName}
        </span>
        <span className="text-[color:var(--faint)]">·</span>
        <span className="badge">{isDiary ? "日记" : "笔记"}</span>
        <span className="mono">{formatDay(item.date)}</span>
        {item.time ? <span className="mono text-[color:var(--faint)]">{item.time}</span> : null}
        <span className="ml-auto flex items-center gap-2 text-[11.5px] text-[color:var(--muted)]">
          {weatherInfo ? <span>{weatherInfo.label}</span> : null}
          {weatherInfo && moodInfo ? (
            <span className="text-[color:var(--faint)]">·</span>
          ) : null}
          {moodInfo ? <span>{moodInfo.label}</span> : null}
        </span>
      </div>

      <h3 className="mt-3 text-[16.5px] font-semibold leading-7 tracking-[-0.01em]">
        {isDiary ? (
          item.title
        ) : (
          <Link
            href={`/posts/${item.id}/`}
            className="underline-offset-4 transition-colors hover:text-[color:var(--accent)] hover:underline"
          >
            {item.title}
          </Link>
        )}
      </h3>

      <div className="relative mt-2">
        <div
          className={
            "text-[14px] leading-7 text-[color:color-mix(in_srgb,var(--text)_90%,var(--muted))] " +
            (expanded || !collapsible ? "" : "max-h-[168px] overflow-hidden")
          }
        >
          <FeedContent content={item.content} />
        </div>
        {!expanded && collapsible ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[color:var(--bg)] to-transparent" />
        ) : null}
      </div>

      {collapsible ? (
        <button
          type="button"
          className="mt-1 text-[12px] text-[color:var(--accent)] underline-offset-4 hover:underline"
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? "收起" : "展开全文"}
        </button>
      ) : null}

      <PhotoGrid
        photos={item.photos}
        onOpen={(index) => onOpenPhoto(item.photos, index)}
      />

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[color:var(--border)] pt-3">
        {item.tags.length ? (
          <div className="flex flex-wrap gap-1.5">
            {item.tags.map((tag) => (
              <span key={tag} className="tag">
                #{tag}
              </span>
            ))}
          </div>
        ) : (
          <span className="text-[11.5px] text-[color:var(--muted)]">
            {isDiary ? "日记" : "笔记"}
            {item.photos.length ? ` · ${item.photos.length} 张照片` : ""}
          </span>
        )}
        <span className="ml-auto text-[11px] text-[color:var(--faint)]">
          {countChars(item.content)} 字 · 约 {readingMinutes(item.content)} 分钟
        </span>
      </div>
    </article>
  );
}

export function TimelineFeed({
  items,
  authorName,
}: {
  items: FeedItem[];
  authorName: string;
}) {
  const [lightbox, setLightbox] = useState<{ photos: string[]; index: number } | null>(
    null
  );

  const groups = useMemo(() => {
    const map = new Map<string, FeedItem[]>();
    items.forEach((item) => {
      const key = toDayKey(item.date).slice(0, 7) || "unknown";
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    });
    return Array.from(map.entries());
  }, [items]);

  const stats = useMemo(() => {
    const diaryCount = items.filter((item) => item.type === "diary").length;
    const noteCount = items.filter((item) => item.type === "note").length;
    const photoCount = items.reduce((sum, item) => sum + item.photos.length, 0);
    return { diaryCount, noteCount, photoCount };
  }, [items]);

  function step(delta: number) {
    setLightbox((prev) => {
      if (!prev) return prev;
      const next = (prev.index + delta + prev.photos.length) % prev.photos.length;
      return { ...prev, index: next };
    });
  }

  return (
    <div className="container pb-20">
      <div className="pageHeader border-b-0 pb-8">
        <div className="pageMeta">Timeline</div>
        <h1 className="pageTitle">时间流</h1>
        <p className="pageLead">{authorName}的日记与笔记，按时间倒序汇在一处。</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[color:var(--border)] pt-4 text-[12px] text-[color:var(--muted)]">
          <span>
            <span className="text-[color:var(--text)]">{items.length}</span> 条记录
          </span>
          <span>{stats.diaryCount} 日记</span>
          <span>{stats.noteCount} 笔记</span>
          <span>{stats.photoCount} 张照片</span>
        </div>
      </div>

      {groups.length ? (
        <div className="mx-auto mt-4 flex max-w-3xl flex-col gap-10">
          {groups.map(([month, monthItems]) => {
            return (
              <section key={month} className="flex flex-col">
                <div className="flex items-baseline gap-3">
                  <span className="mono text-[color:var(--text)]">
                    {month === "unknown" ? "未标注月份" : formatMonth(monthItems[0]?.date)}
                  </span>
                  <span className="h-px flex-1 bg-[color:var(--border)]" />
                  <span className="mono">{monthItems.length} 条</span>
                </div>
                <div className="flex flex-col">
                  {monthItems.map((item) => (
                    <FeedCard
                      key={`${item.type}-${item.id}`}
                      item={item}
                      authorName={authorName}
                      onOpenPhoto={(photos, index) => setLightbox({ photos, index })}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="empty mx-auto mt-6 max-w-3xl">
          还没有公开的记录，去后台写下第一篇吧。
        </div>
      )}

      {lightbox ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          onClick={() => setLightbox(null)}
        >
          <Image
            src={lightbox.photos[lightbox.index]}
            alt="预览"
            width={1600}
            height={1600}
            unoptimized
            className="max-h-full max-w-full rounded-[4px] object-contain"
          />
          <button
            type="button"
            className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-[4px] border border-white/20 text-white transition-colors hover:bg-white/10"
            onClick={() => setLightbox(null)}
            aria-label="关闭预览"
          >
            <X size={17} />
          </button>
          {lightbox.photos.length > 1 ? (
            <>
              <button
                type="button"
                className="absolute left-4 flex h-9 w-9 items-center justify-center rounded-[4px] border border-white/20 text-white transition-colors hover:bg-white/10"
                onClick={(e) => {
                  e.stopPropagation();
                  step(-1);
                }}
                aria-label="上一张"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                className="absolute right-4 flex h-9 w-9 items-center justify-center rounded-[4px] border border-white/20 text-white transition-colors hover:bg-white/10"
                onClick={(e) => {
                  e.stopPropagation();
                  step(1);
                }}
                aria-label="下一张"
              >
                <ChevronRight size={18} />
              </button>
              <div className="absolute bottom-5 font-mono text-[11px] text-white/80">
                {lightbox.index + 1} / {lightbox.photos.length}
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
