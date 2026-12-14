"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Loader2, PenLine, Plus, Search, Trash2 } from "lucide-react";

import {
  autoSummary,
  formatDiaryDate,
  getMoodInfo,
  getWeatherInfo,
  type DiaryEntry,
} from "@/lib/diary";

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    credentials: "include",
  });
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const msg =
      data && typeof data === "object" && "error" in data
        ? String((data as { error: unknown }).error)
        : `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data as T;
}

function errorMessage(e: unknown) {
  return e instanceof Error ? e.message : "Unknown error";
}

export function DiaryList() {
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("加载中…");
  const [isLoading, setIsLoading] = useState(true);

  async function refresh() {
    try {
      const data = await api<DiaryEntry[]>("/api/admin/diary/");
      setEntries(data);
      setStatus("");
    } catch (e: unknown) {
      setStatus(`加载失败：${errorMessage(e)}`);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return entries;
    const lower = search.toLowerCase();
    return entries.filter(
      (e) =>
        e.title.toLowerCase().includes(lower) ||
        e.content.toLowerCase().includes(lower) ||
        e.tags.some((t) => t.toLowerCase().includes(lower))
    );
  }, [entries, search]);

  const stats = useMemo(() => {
    const month = new Date().toISOString().slice(0, 7);
    return {
      total: entries.length,
      month: entries.filter((e) => e.date.startsWith(month)).length,
      photos: entries.reduce((sum, e) => sum + e.photos.length, 0),
    };
  }, [entries]);

  async function remove(id: string) {
    if (!confirm("确定删除这篇日记？")) return;
    setStatus("删除中…");
    try {
      await api(`/api/admin/diary/${encodeURIComponent(id)}/`, {
        method: "DELETE",
      });
      await refresh();
      setStatus("已删除");
    } catch (e: unknown) {
      setStatus(`删除失败：${errorMessage(e)}`);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <div className="text-[10px] uppercase tracking-[0.22em] text-[color:var(--muted)]">
            Diary Studio
          </div>
          <div className="mt-1 text-xl font-semibold tracking-tight">日记</div>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[color:var(--muted)]">
            <span>共 {stats.total} 篇</span>
            <span className="text-[color:var(--border)]">·</span>
            <span>本月 {stats.month} 篇</span>
            <span className="text-[color:var(--border)]">·</span>
            <span>{stats.photos} 张照片</span>
            {status ? (
              <>
                <span className="text-[color:var(--border)]">·</span>
                <span>{status}</span>
              </>
            ) : null}
          </div>
        </div>
        <Link href="/admin/diary/new/" className="button buttonPrimary text-xs">
          <Plus size={14} />
          写日记
        </Link>
      </div>

      <div className="card p-5">
        <label className="flex items-center gap-2 rounded-full border border-[color:var(--border)] bg-[color:var(--panel)] px-4 py-2.5 text-sm">
          <Search size={14} className="text-[color:var(--muted)]" />
          <input
            className="w-full bg-transparent outline-none"
            placeholder="搜索标题 / 正文 / 标签"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>

        <div className="mt-4 flex flex-col gap-2">
          {isLoading ? (
            <div className="flex items-center gap-2 py-10 text-sm text-[color:var(--muted)]">
              <Loader2 size={14} className="animate-spin" />
              加载中…
            </div>
          ) : filtered.length ? (
            filtered.map((entry) => {
              const moodInfo = getMoodInfo(entry.mood);
              const weatherInfo = getWeatherInfo(entry.weather);
              return (
                <div
                  key={entry.id}
                  className="group flex items-start gap-4 rounded-2xl border border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--panel)_60%,transparent)] p-4 transition-colors hover:border-[color:color-mix(in_srgb,var(--accent)_35%,var(--border))]"
                >
                  <div className="w-[104px] shrink-0 text-xs text-[color:var(--muted)]">
                    <div className="font-mono">{entry.date}</div>
                    <div className="mt-1 flex items-center gap-1.5">
                      {moodInfo ? <span>{moodInfo.emoji}</span> : null}
                      {weatherInfo ? <span>{weatherInfo.emoji}</span> : null}
                      {entry.photos.length ? (
                        <span className="text-[10px]">📷{entry.photos.length}</span>
                      ) : null}
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold tracking-tight">
                      {entry.title}
                    </div>
                    <div className="mt-1 line-clamp-2 text-xs leading-6 text-[color:var(--muted)]">
                      {autoSummary(entry.content, 120)}
                    </div>
                    {entry.tags.length ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {entry.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full border border-[color:var(--border)] px-2 py-0.5 text-[10px] font-mono text-[color:var(--muted)]"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <Link
                      href={`/admin/diary/${entry.id}/`}
                      className="button text-xs"
                    >
                      <PenLine size={13} />
                      编辑
                    </Link>
                    <button
                      className="button text-xs"
                      onClick={() => remove(entry.id)}
                      aria-label={`删除 ${entry.title}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="flex flex-col items-start gap-3 py-12">
              <div className="text-sm text-[color:var(--muted)]">
                {search ? "没有匹配的日记" : "还没有日记，写下第一篇吧。"}
              </div>
              {search ? null : (
                <Link href="/admin/diary/new/" className="button buttonPrimary text-xs">
                  <Plus size={14} />
                  写日记
                </Link>
              )}
            </div>
          )}
        </div>
      </div>

      {entries.length ? (
        <div className="text-xs text-[color:var(--muted)]">
          最近一次记录：{formatDiaryDate(entries[0].date)}
        </div>
      ) : null}
    </div>
  );
}
