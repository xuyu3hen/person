"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Feather,
  Images,
  RadioTower,
  X,
} from "lucide-react";

import {
  countChars,
  formatDiaryDate,
  getMoodInfo,
  getWeatherInfo,
  readingMinutes,
} from "@/lib/diary";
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
          className="rounded bg-[color:color-mix(in_srgb,var(--accent)_12%,transparent)] px-1.5 py-0.5 font-mono text-[0.92em]"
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
              className="border-l-2 border-[color:color-mix(in_srgb,var(--accent)_45%,var(--border))] pl-3 text-[color:var(--muted)]"
            >
              {renderInline(line.replace(/^>\s?/, ""))}
            </div>
          );
        }
        if (/^[-*+]\s+/.test(line)) {
          return (
            <div key={i} className="flex gap-2">
              <span className="mt-[2px] text-[color:var(--accent)]">·</span>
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
        className="mt-3 block w-full overflow-hidden rounded-2xl border border-[color:var(--border)]"
        onClick={() => onOpen(0)}
      >
        <Image
          src={photos[0]}
          alt="照片"
          width={1200}
          height={800}
          unoptimized
          className="max-h-[420px] w-full object-cover transition-transform duration-500 hover:scale-[1.02]"
        />
      </button>
    );
  }

  return (
    <div
      className={`mt-3 grid gap-2 ${
        photos.length === 2 ? "grid-cols-2" : "grid-cols-3"
      }`}
    >
      {photos.map((url, i) => (
        <button
          key={url}
          type="button"
          className="group relative aspect-square overflow-hidden rounded-xl border border-[color:var(--border)]"
          onClick={() => onOpen(i)}
        >
          <Image
            src={url}
            alt={`照片 ${i + 1}`}
            width={600}
            height={600}
            unoptimized
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.06]"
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
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="card p-5 sm:p-6"
    >
      <div className="flex gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[color:color-mix(in_srgb,var(--accent)_30%,var(--border))] bg-[linear-gradient(135deg,color-mix(in_srgb,var(--accent)_32%,transparent),color-mix(in_srgb,var(--accent-strong)_10%,transparent))] text-lg shadow-[0_8px_22px_color-mix(in_srgb,var(--accent)_14%,transparent)]">
          {isDiary ? moodInfo?.emoji ?? "🪶" : "✏️"}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-sm font-semibold tracking-tight">
              {authorName}
            </span>
            <span className="rounded-full border border-[color:var(--border)] px-1.5 py-0.5 text-[10px] text-[color:var(--muted)]">
              {isDiary ? "日记" : "笔记"}
            </span>
            <span className="text-xs text-[color:var(--muted)]">
              {formatDiaryDate(item.date)}
            </span>
            {item.time ? (
              <>
                <span className="text-[10px] text-[color:var(--muted)]">·</span>
                <span className="text-xs text-[color:var(--muted)]">
                  {item.time}
                </span>
              </>
            ) : null}
            <span className="ml-auto flex items-center gap-1.5">
              {weatherInfo ? (
                <span
                  className="rounded-full border border-[color:var(--border)] px-2 py-0.5 text-[11px] text-[color:var(--muted)]"
                  title={weatherInfo.label}
                >
                  {weatherInfo.emoji} {weatherInfo.label}
                </span>
              ) : null}
              {moodInfo ? (
                <span
                  className="rounded-full border border-[color:color-mix(in_srgb,var(--accent)_24%,var(--border))] bg-[color:color-mix(in_srgb,var(--accent)_8%,transparent)] px-2 py-0.5 text-[11px] text-[color:var(--accent)]"
                  title={moodInfo.label}
                >
                  {moodInfo.emoji} {moodInfo.label}
                </span>
              ) : null}
            </span>
          </div>

          <h3 className="mt-2.5 text-[17px] font-semibold leading-7 tracking-tight">
            {isDiary ? (
              item.title
            ) : (
              <Link
                href={`/posts/${item.id}/`}
                className="transition-colors hover:text-[color:var(--accent)]"
              >
                {item.title}
              </Link>
            )}
          </h3>

          <div className="relative mt-2">
            <div
              className={
                "text-[14.5px] leading-7 text-[color:color-mix(in_srgb,var(--text)_92%,var(--muted))] " +
                (expanded || !collapsible ? "" : "max-h-[168px] overflow-hidden")
              }
            >
              <FeedContent content={item.content} />
            </div>
            {!expanded && collapsible ? (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[color:color-mix(in_srgb,var(--panel-strong)_92%,transparent)] to-transparent" />
            ) : null}
          </div>

          {collapsible ? (
            <button
              type="button"
              className="mt-1 text-xs text-[color:var(--accent)] transition-opacity hover:opacity-80"
              onClick={() => setExpanded((v) => !v)}
            >
              {expanded ? "收起" : "展开全文"}
            </button>
          ) : null}

          <PhotoGrid
            photos={item.photos}
            onOpen={(index) => onOpenPhoto(item.photos, index)}
          />

          <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[color:var(--border)] pt-3">
            {item.tags.length ? (
              <div className="flex flex-wrap gap-1.5">
                {item.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--panel)_70%,transparent)] px-2.5 py-0.5 text-[11px] font-mono text-[color:var(--muted)] transition-colors hover:border-[color:var(--accent)] hover:text-[color:var(--accent)]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-[11px] text-[color:var(--muted)]">
                {item.photos.length ? `${item.photos.length} 张照片` : "生活碎片"}
              </span>
            )}
            <span className="ml-auto flex items-center gap-1 text-[11px] text-[color:var(--muted)]">
              <Feather size={11} />
              {countChars(item.content)} 字 · 约 {readingMinutes(item.content)} 分钟
            </span>
          </div>
        </div>
      </div>
    </motion.article>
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
      const key = item.date.slice(0, 7);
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
    <div className="container pb-16 pt-10">
      {/* 个人资料条 */}
      <div className="card relative overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--accent)_22%,transparent),transparent_68%)] blur-2xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[color:color-mix(in_srgb,var(--accent)_32%,var(--border))] bg-[linear-gradient(135deg,color-mix(in_srgb,var(--accent)_34%,transparent),color-mix(in_srgb,var(--accent-strong)_8%,transparent))] text-2xl shadow-[0_16px_40px_color-mix(in_srgb,var(--accent)_18%,transparent)]">
            🪶
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-[11px] uppercase tracking-[0.22em] text-[color:var(--muted)]">
                Daily Notes
              </span>
              <RadioTower size={12} className="text-[color:var(--accent)]" />
            </div>
            <h1 className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-[30px]">
              {authorName}的时间流
            </h1>
            <p className="mt-1.5 max-w-xl text-sm leading-6 text-[color:var(--muted)]">
              日记和笔记本质是一回事，这里按时间倒序统一呈现：心情、天气、照片和零散的想法。
            </p>
          </div>
          <div className="flex items-center gap-5 sm:flex-col sm:items-end sm:gap-2">
            <div className="text-right">
              <div className="text-2xl font-semibold tracking-tight">
                {items.length}
              </div>
              <div className="text-[11px] uppercase tracking-[0.16em] text-[color:var(--muted)]">
                条记录
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[color:var(--muted)]">
              <span>{stats.diaryCount} 日记</span>
              <span>{stats.noteCount} 笔记</span>
              <span className="inline-flex items-center gap-1">
                <Images size={12} />
                {stats.photoCount} 张照片
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 时间线 */}
      {groups.length ? (
        <div className="mx-auto mt-8 flex max-w-3xl flex-col gap-7">
          {groups.map(([month, monthItems]) => {
            const [year, mon] = month.split("-");
            return (
              <section key={month} className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <span className="rounded-full border border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--panel)_70%,transparent)] px-3 py-1 text-[11px] font-mono tracking-[0.12em] text-[color:var(--muted)]">
                    {year} 年 {Number(mon)} 月
                  </span>
                  <span className="h-px flex-1 bg-[color:var(--border)]" />
                  <span className="text-[11px] text-[color:var(--muted)]">
                    {monthItems.length} 条
                  </span>
                </div>
                <div className="flex flex-col gap-3.5">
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
        <div className="card mx-auto mt-8 max-w-3xl p-12 text-center">
          <div className="text-sm text-[color:var(--muted)]">
            还没有公开的记录，去后台写下第一篇吧。
          </div>
        </div>
      )}

      {/* 图片预览 */}
      {lightbox ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setLightbox(null)}
        >
          <Image
            src={lightbox.photos[lightbox.index]}
            alt="预览"
            width={1600}
            height={1600}
            unoptimized
            className="max-h-full max-w-full rounded-lg object-contain"
          />
          <button
            type="button"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/30"
            onClick={() => setLightbox(null)}
            aria-label="关闭预览"
          >
            <X size={18} />
          </button>
          {lightbox.photos.length > 1 ? (
            <>
              <button
                type="button"
                className="absolute left-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/30"
                onClick={(e) => {
                  e.stopPropagation();
                  step(-1);
                }}
                aria-label="上一张"
              >
                <ChevronLeft size={20} />
              </button>
              <button
                type="button"
                className="absolute right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/30"
                onClick={(e) => {
                  e.stopPropagation();
                  step(1);
                }}
                aria-label="下一张"
              >
                <ChevronRight size={20} />
              </button>
              <div className="absolute bottom-5 rounded-full bg-white/10 px-3 py-1 text-xs text-white">
                {lightbox.index + 1} / {lightbox.photos.length}
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
