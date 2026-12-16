"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ImagePlus, Loader2 } from "lucide-react";

import {
  MAX_PHOTO_SIZE,
  MAX_PHOTOS,
  MOODS,
  WEATHERS,
  autoTitle,
  formatDiaryDate,
  parseTags,
  suggestTags,
  todayYmd,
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

function normalizeYmd(value: string, fallback: string) {
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  const d = new Date(fallback);
  if (Number.isNaN(d.getTime())) return todayYmd();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function DiaryComposer({
  entry,
  onSaved,
  onDeleted,
  onCancel,
}: {
  entry: DiaryEntry | null;
  onSaved: (entry: DiaryEntry) => void;
  onDeleted: () => void;
  onCancel: () => void;
}) {
  const [date, setDate] = useState(
    entry ? normalizeYmd(entry.date, entry.createdAt) : todayYmd()
  );
  const [title, setTitle] = useState(entry?.title ?? "");
  const [titleTouched, setTitleTouched] = useState(Boolean(entry));
  const [content, setContent] = useState(entry?.content ?? "");
  const [mood, setMood] = useState(entry?.mood ?? "");
  const [weather, setWeather] = useState(entry?.weather ?? "");
  const [tagsText, setTagsText] = useState((entry?.tags ?? []).join(", "));
  const [photos, setPhotos] = useState<string[]>(entry?.photos ?? []);
  const [tagSuggestions, setTagSuggestions] = useState<string[]>([]);
  const [status, setStatus] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    (async () => {
      try {
        const entries = await api<DiaryEntry[]>("/api/admin/diary/");
        setTagSuggestions(suggestTags(entries));
      } catch {
        // 标签建议是可选能力，失败不影响写作
      }
    })();
  }, []);

  const tags = useMemo(() => parseTags(tagsText), [tagsText]);

  function handleContentChange(value: string) {
    setContent(value);
    if (!titleTouched) setTitle(autoTitle(value));
  }

  async function handlePhotoSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    if (photos.length + files.length > MAX_PHOTOS) {
      setStatus(`最多只能上传 ${MAX_PHOTOS} 张照片`);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setIsUploading(true);
    setStatus("上传照片中…");
    const uploaded: string[] = [];
    for (const file of Array.from(files)) {
      if (file.size > MAX_PHOTO_SIZE) {
        setStatus(`照片 ${file.name} 超过 5MB 限制`);
        continue;
      }
      try {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: formData,
          credentials: "include",
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "上传失败");
        uploaded.push(data.url as string);
      } catch (e: unknown) {
        setStatus(`上传失败：${errorMessage(e)}`);
      }
    }
    if (uploaded.length > 0) {
      setPhotos((prev) => [...prev, ...uploaded].slice(0, MAX_PHOTOS));
      setStatus("照片已添加");
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
    setIsUploading(false);
  }

  async function save() {
    if (isSaving) return;
    if (!title.trim() || !content.trim()) {
      setStatus("标题和正文都需要内容");
      return;
    }
    setIsSaving(true);
    setStatus("保存中…");
    try {
      const payload = {
        date,
        title: title.trim(),
        content,
        mood,
        weather,
        tags,
        photos,
      };
      const saved = entry
        ? await api<DiaryEntry>(`/api/admin/diary/${encodeURIComponent(entry.id)}/`, {
            method: "PUT",
            body: JSON.stringify(payload),
          })
        : await api<DiaryEntry>("/api/admin/diary/", {
            method: "POST",
            body: JSON.stringify(payload),
          });
      setStatus("已保存");
      onSaved(saved);
    } catch (e: unknown) {
      setStatus(`保存失败：${errorMessage(e)}`);
    } finally {
      setIsSaving(false);
    }
  }

  async function remove() {
    if (!entry) return;
    if (!confirm("确定删除这篇日记？")) return;
    setStatus("删除中…");
    try {
      await api(`/api/admin/diary/${encodeURIComponent(entry.id)}/`, {
        method: "DELETE",
      });
      onDeleted();
    } catch (e: unknown) {
      setStatus(`删除失败：${errorMessage(e)}`);
    }
  }

  return (
    <div className="card flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="badge">日记</span>
          <div className="text-[13px] font-semibold tracking-tight">
            {entry ? "编辑日记" : "新建日记"}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="button buttonPrimary"
            onClick={save}
            disabled={isSaving}
          >
            {isSaving ? "保存中..." : "保存"}
          </button>
          <button type="button" className="button" onClick={onCancel} disabled={isSaving}>
            关闭
          </button>
          {entry ? (
            <button
              type="button"
              className="button buttonDanger"
              onClick={remove}
              disabled={isSaving}
            >
              删除
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="input flex w-auto items-center gap-2 py-2">
          <CalendarDays size={13} className="text-[color:var(--muted)]" />
          <input
            type="date"
            value={date}
            max={todayYmd()}
            onChange={(e) => setDate(e.target.value)}
            className="bg-transparent text-[13px] outline-none"
            disabled={isSaving}
          />
        </label>
        <span className="text-[11.5px] text-[color:var(--muted)]">
          {formatDiaryDate(date)}
        </span>
      </div>

      <input
        className="input font-semibold"
        value={title}
        placeholder="标题（会随正文首行自动生成）"
        onChange={(e) => {
          setTitleTouched(true);
          setTitle(e.target.value);
        }}
        disabled={isSaving}
      />

      <textarea
        className="textarea min-h-[320px]"
        value={content}
        onChange={(e) => handleContentChange(e.target.value)}
        placeholder="今天发生了什么？支持 Markdown 文本…"
        disabled={isSaving}
      />

      <input
        className="input"
        value={tagsText}
        onChange={(e) => setTagsText(e.target.value)}
        placeholder="标签（逗号分隔）"
        disabled={isSaving}
      />

      {tagSuggestions.length ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-[color:var(--muted)]">常用标签</span>
          {tagSuggestions.map((tag) => {
            const active = tags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() =>
                  setTagsText(
                    (active ? tags.filter((t) => t !== tag) : [...tags, tag]).join(", ")
                  )
                }
                className={`tag transition-colors ${
                  active
                    ? "border-[color:var(--accent)] text-[color:var(--accent)]"
                    : "hover:border-[color:var(--border-strong)] hover:text-[color:var(--text)]"
                }`}
              >
                #{tag}
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="border-t border-[color:var(--border)] pt-4">
        <div className="pageMeta">心情</div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {MOODS.map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() => setMood(mood === m.value ? "" : m.value)}
              disabled={isSaving}
              className={`tag transition-colors ${
                mood === m.value
                  ? "border-[color:var(--accent)] text-[color:var(--accent)]"
                  : "hover:border-[color:var(--border-strong)] hover:text-[color:var(--text)]"
              }`}
            >
              {m.emoji} {m.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="pageMeta">天气</div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {WEATHERS.map((w) => (
            <button
              key={w.value}
              type="button"
              onClick={() => setWeather(weather === w.value ? "" : w.value)}
              disabled={isSaving}
              className={`tag transition-colors ${
                weather === w.value
                  ? "border-[color:var(--accent)] text-[color:var(--accent)]"
                  : "hover:border-[color:var(--border-strong)] hover:text-[color:var(--text)]"
              }`}
            >
              {w.emoji} {w.label}
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-[color:var(--border)] pt-4">
        <div className="flex items-center justify-between">
          <div className="pageMeta">照片</div>
          <span className="mono">
            {photos.length}/{MAX_PHOTOS}
          </span>
        </div>
        {photos.length ? (
          <div className="mt-3 grid grid-cols-4 gap-2">
            {photos.map((url, i) => (
              <div key={url} className="group relative">
                <Image
                  src={url}
                  alt={`照片 ${i + 1}`}
                  width={120}
                  height={120}
                  unoptimized
                  className="h-20 w-full rounded-[4px] border border-[color:var(--border)] object-cover"
                />
                <button
                  type="button"
                  className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-[3px] bg-[color:var(--danger)] text-[11px] text-[color:var(--bg)] opacity-0 transition-opacity group-hover:opacity-100"
                  onClick={() => setPhotos((prev) => prev.filter((_, idx) => idx !== i))}
                  disabled={isSaving}
                  aria-label="移除照片"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        ) : null}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handlePhotoSelect}
          disabled={isSaving || isUploading || photos.length >= MAX_PHOTOS}
        />
        <button
          type="button"
          className="button mt-3 w-full text-xs"
          onClick={() => fileInputRef.current?.click()}
          disabled={isSaving || isUploading || photos.length >= MAX_PHOTOS}
        >
          {isUploading ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <ImagePlus size={14} />
          )}
          {isUploading ? "上传中" : "添加照片"}
        </button>
        <div className="mt-2 text-[10.5px] text-[color:var(--faint)]">
          每张 ≤ 5MB，最多 {MAX_PHOTOS} 张。
        </div>
      </div>

      {status ? (
        <div className="text-[11.5px] text-[color:var(--muted)]">{status}</div>
      ) : null}
    </div>
  );
}
