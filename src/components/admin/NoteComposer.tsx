"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ImagePlus, Loader2 } from "lucide-react";

import {
  MAX_PHOTO_SIZE,
  MAX_PHOTOS,
  MOODS,
  WEATHERS,
  formatDiaryDate,
  parseTags,
  suggestTags,
  type DiaryEntry,
} from "@/lib/diary";

export type ComposeKind = "note" | "article" | "diary";

export type ComposeNote = {
  id: string;
  title: string;
  content: string;
  visibility: "private" | "public";
  tags: string[];
  createdAt: string;
};

const KIND_OPTIONS: { key: ComposeKind; label: string }[] = [
  { key: "note", label: "笔记" },
  { key: "article", label: "文章" },
  { key: "diary", label: "日记" },
];

const KIND_HINTS: Record<ComposeKind, string> = {
  note: "私有笔记，只有你自己能看到。",
  article: "公开文章，会出现在前台的笔记列表里。",
  diary: "日记按日期归档，可选心情、天气与照片。",
};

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

function toYmd(value: string) {
  return /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : "";
}

function toLocalInput(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${day}T${hh}:${mm}`;
}

export function NoteComposer({
  kind,
  onKindChange,
  note,
  diary,
  onSaved,
  onReset,
}: {
  kind: ComposeKind;
  onKindChange: (kind: ComposeKind) => void;
  note: ComposeNote | null;
  diary: DiaryEntry | null;
  onSaved: (payload: { kind: ComposeKind; id: string }) => void;
  onReset: () => void;
}) {
  const editingNote = kind !== "diary" ? note : null;
  const editingDiary = kind === "diary" ? diary : null;

  const [title, setTitle] = useState(editingDiary?.title ?? editingNote?.title ?? "");
  const [content, setContent] = useState(
    editingDiary?.content ?? editingNote?.content ?? ""
  );
  const [tagsText, setTagsText] = useState(
    (editingDiary?.tags ?? editingNote?.tags ?? []).join(", ")
  );
  const [createdAt, setCreatedAt] = useState(
    editingNote ? toLocalInput(editingNote.createdAt) : ""
  );
  const [diaryDate, setDiaryDate] = useState(
    editingDiary ? toYmd(editingDiary.date) : ""
  );
  const [mood, setMood] = useState(editingDiary?.mood ?? "");
  const [weather, setWeather] = useState(editingDiary?.weather ?? "");
  const [photos, setPhotos] = useState<string[]>(editingDiary?.photos ?? []);
  const [tagSuggestions, setTagSuggestions] = useState<string[]>([]);
  const [status, setStatus] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (kind !== "diary") return;
    (async () => {
      try {
        const entries = await api<DiaryEntry[]>("/api/admin/diary/");
        setTagSuggestions(suggestTags(entries));
      } catch {
        // 标签建议是可选能力，失败不影响写作
      }
    })();
  }, [kind]);

  const tags = useMemo(() => parseTags(tagsText), [tagsText]);
  const chars = content.replace(/\s/g, "").length;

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
      if (kind === "diary") {
        if (!diaryDate) {
          setStatus("请先选择日记日期");
          setIsSaving(false);
          return;
        }
        const payload = {
          date: diaryDate,
          title: title.trim(),
          content,
          mood,
          weather,
          tags,
          photos,
        };
        const saved = editingDiary
          ? await api<DiaryEntry>(
              `/api/admin/diary/${encodeURIComponent(editingDiary.id)}/`,
              { method: "PUT", body: JSON.stringify(payload) }
            )
          : await api<DiaryEntry>("/api/admin/diary/", {
              method: "POST",
              body: JSON.stringify(payload),
            });
        setStatus("已保存");
        onSaved({ kind, id: saved.id });
        return;
      }

      const payload = {
        title: title.trim(),
        content,
        visibility: kind === "article" ? "public" : "private",
        tags,
        createdAt: createdAt ? new Date(createdAt).toISOString() : undefined,
      };
      const saved = editingNote
        ? await api<ComposeNote>(`/api/admin/notes/${encodeURIComponent(editingNote.id)}/`, {
            method: "PUT",
            body: JSON.stringify(payload),
          })
        : await api<ComposeNote>("/api/admin/notes/", {
            method: "POST",
            body: JSON.stringify(payload),
          });
      setStatus("已保存");
      onSaved({ kind, id: saved.id });
    } catch (e: unknown) {
      setStatus(`保存失败：${errorMessage(e)}`);
    } finally {
      setIsSaving(false);
    }
  }

  function resetDraft() {
    setTitle("");
    setContent("");
    setTagsText("");
    setCreatedAt("");
    setDiaryDate("");
    setMood("");
    setWeather("");
    setPhotos([]);
    setStatus("");
    onReset();
  }

  return (
    <div className="card p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="seg" role="group" aria-label="内容类型">
          {KIND_OPTIONS.map((option) => (
            <button
              key={option.key}
              type="button"
              aria-pressed={kind === option.key}
              className={`segItem ${kind === option.key ? "segItemActive" : ""}`}
              onClick={() => onKindChange(option.key)}
            >
              {option.label}
            </button>
          ))}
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
          <button type="button" className="button" onClick={resetDraft} disabled={isSaving}>
            清空
          </button>
        </div>
      </div>

      <div className="mt-2 text-[11.5px] text-[color:var(--muted)]">
        {KIND_HINTS[kind]}
        {editingNote || editingDiary ? " · 正在编辑已有内容" : ""}
      </div>

      <input
        className="mt-6 w-full border-0 bg-transparent text-[clamp(1.5rem,3vw,2rem)] font-semibold tracking-[-0.03em] outline-none placeholder:text-[color:var(--faint)]"
        value={title}
        placeholder="标题"
        onChange={(e) => setTitle(e.target.value)}
        disabled={isSaving}
      />

      <textarea
        className="textarea mt-4 min-h-[52vh] resize-none text-[15px] leading-8"
        value={content}
        placeholder="开始写正文，支持 Markdown 文本…"
        onChange={(e) => setContent(e.target.value)}
        disabled={isSaving}
      />

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="pageMeta">标签</span>
          <input
            className="input"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="用逗号分隔"
            disabled={isSaving}
          />
        </label>
        {kind === "diary" ? (
          <label className="flex flex-col gap-1.5">
            <span className="pageMeta">日期（必选）</span>
            <span className="input flex items-center gap-2 py-2">
              <CalendarDays size={13} className="text-[color:var(--muted)]" />
              <input
                type="date"
                value={diaryDate}
                onChange={(e) => setDiaryDate(e.target.value)}
                className="w-full bg-transparent text-[13px] outline-none"
                disabled={isSaving}
              />
            </span>
            <span className="text-[11px] text-[color:var(--faint)]">
              {diaryDate ? formatDiaryDate(diaryDate) : "未选择日期"}
            </span>
          </label>
        ) : (
          <label className="flex flex-col gap-1.5">
            <span className="pageMeta">日期（可选）</span>
            <input
              type="datetime-local"
              className="input"
              value={createdAt}
              onChange={(e) => setCreatedAt(e.target.value)}
              disabled={isSaving}
            />
            <span className="text-[11px] text-[color:var(--faint)]">
              留空则按保存时间记录
            </span>
          </label>
        )}
      </div>

      {kind === "diary" ? (
        <div className="mt-5 flex flex-col gap-4 border-t border-[color:var(--border)] pt-5">
          <div>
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

          <div>
            <div className="flex items-center justify-between">
              <div className="pageMeta">照片</div>
              <span className="mono">
                {photos.length}/{MAX_PHOTOS}
              </span>
            </div>
            {photos.length ? (
              <div className="mt-2 grid grid-cols-5 gap-2">
                {photos.map((url, i) => (
                  <div key={url} className="group relative">
                    <Image
                      src={url}
                      alt={`照片 ${i + 1}`}
                      width={120}
                      height={120}
                      unoptimized
                      className="h-16 w-full rounded-[4px] border border-[color:var(--border)] object-cover"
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
              className="button mt-2 text-xs"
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
          </div>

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
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[color:var(--border)] pt-4">
        <span className="mono">{chars} 字</span>
        <span className="text-[11.5px] text-[color:var(--muted)]">{status}</span>
      </div>
    </div>
  );
}
