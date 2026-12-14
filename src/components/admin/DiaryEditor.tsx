"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  ImagePlus,
  Loader2,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";

import {
  MAX_PHOTO_SIZE,
  MAX_PHOTOS,
  MOODS,
  WEATHERS,
  autoSummary,
  autoTitle,
  countChars,
  formatDiaryDate,
  formatDiaryTime,
  getMoodInfo,
  getWeatherInfo,
  parseTags,
  readingMinutes,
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

export function DiaryEditor({
  mode,
  entry,
}: {
  mode: "create" | "edit";
  entry?: DiaryEntry;
}) {
  const router = useRouter();

  const [date, setDate] = useState(entry?.date ?? todayYmd());
  const [title, setTitle] = useState(entry?.title ?? "");
  const [titleTouched, setTitleTouched] = useState(mode === "edit");
  const [content, setContent] = useState(entry?.content ?? "");
  const [mood, setMood] = useState(entry?.mood ?? "");
  const [weather, setWeather] = useState(entry?.weather ?? "");
  const [tagsText, setTagsText] = useState((entry?.tags ?? []).join(", "));
  const [photos, setPhotos] = useState<string[]>(entry?.photos ?? []);

  const [tagSuggestions, setTagSuggestions] = useState<string[]>([]);
  const [status, setStatus] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    (async () => {
      try {
        const entries = await api<DiaryEntry[]>("/api/admin/diary/");
        setTagSuggestions(suggestTags(entries));
      } catch {
        // 标签建议是可选的，失败时不影响写作
      }
    })();
  }, []);

  const tags = useMemo(() => parseTags(tagsText), [tagsText]);
  const summary = useMemo(() => autoSummary(content, 110), [content]);
  const chars = countChars(content);
  const minutes = readingMinutes(content);
  const moodInfo = getMoodInfo(mood);
  const weatherInfo = getWeatherInfo(weather);

  function handleContentChange(value: string) {
    setContent(value);
    if (!titleTouched) setTitle(autoTitle(value));
  }

  function toggleTag(tag: string) {
    const next = tags.includes(tag)
      ? tags.filter((t) => t !== tag)
      : [...tags, tag];
    setTagsText(next.join(", "));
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
      } catch (err: unknown) {
        setStatus(`上传失败：${errorMessage(err)}`);
      }
    }

    if (uploaded.length > 0) {
      setPhotos((prev) => [...prev, ...uploaded].slice(0, MAX_PHOTOS));
      setStatus("照片已添加");
    }
    setIsUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function removePhoto(index: number) {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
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

      if (mode === "edit" && entry) {
        await api(`/api/admin/diary/${encodeURIComponent(entry.id)}/`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setStatus(`已保存 · ${formatDiaryTime(new Date().toISOString())}`);
      } else {
        const created = await api<DiaryEntry>("/api/admin/diary/", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        router.replace(`/admin/diary/${created.id}/`);
        setStatus("已保存");
      }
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
      router.push("/admin/diary/");
    } catch (e: unknown) {
      setStatus(`删除失败：${errorMessage(e)}`);
    }
  }

  const inputClass =
    "w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--panel)] px-4 py-3 text-sm outline-none transition-colors focus:border-[color:var(--accent)]";

  return (
    <div className="appShell min-h-screen bg-[color:var(--bg)]">
      <header className="sticky top-0 z-30 border-b border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--bg)_82%,transparent)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-5 py-3">
          <Link href="/admin/diary/" className="button text-xs">
            <ArrowLeft size={14} />
            返回日记
          </Link>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] uppercase tracking-[0.22em] text-[color:var(--muted)]">
              Diary Studio
            </div>
            <div className="text-base font-semibold tracking-tight">
              {mode === "edit" ? "编辑日记" : "写日记"}
            </div>
          </div>
          {status ? (
            <span className="text-xs text-[color:var(--muted)]">{status}</span>
          ) : null}
          {mode === "edit" ? (
            <button className="button text-xs" onClick={remove} disabled={isSaving}>
              <Trash2 size={14} />
              删除
            </button>
          ) : null}
          <button
            className="button buttonPrimary text-xs"
            onClick={save}
            disabled={isSaving}
          >
            {isSaving ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Save size={14} />
            )}
            {isSaving ? "保存中" : "保存"}
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-5 px-5 py-7 lg:grid-cols-[1.65fr_1fr]">
        {/* 写作区 */}
        <section className="card flex flex-col gap-4 p-5">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 rounded-full border border-[color:var(--border)] bg-[color:var(--panel)] px-4 py-2 text-sm">
              <CalendarDays size={14} className="text-[color:var(--accent)]" />
              <input
                type="date"
                value={date}
                max={todayYmd()}
                onChange={(e) => setDate(e.target.value)}
                className="bg-transparent text-sm outline-none"
                disabled={isSaving}
              />
            </label>
            <span className="rounded-full border border-[color:color-mix(in_srgb,var(--accent)_24%,var(--border))] bg-[color:color-mix(in_srgb,var(--accent)_10%,transparent)] px-3 py-1.5 text-xs text-[color:var(--accent)]">
              自动日期 · {formatDiaryDate(date)}
            </span>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[color:var(--muted)]">
                标题
              </span>
              <span className="flex items-center gap-1 text-[11px] text-[color:var(--muted)]">
                <Sparkles size={11} className="text-[color:var(--accent)]" />
                {titleTouched
                  ? "手动编辑后不再自动更新"
                  : "已从正文首行自动生成"}
              </span>
            </div>
            <input
              className={`${inputClass} text-base font-semibold`}
              value={title}
              placeholder="开始写正文，标题会自动出现"
              onChange={(e) => {
                setTitleTouched(true);
                setTitle(e.target.value);
              }}
              disabled={isSaving}
            />
          </div>

          <div className="flex-1">
            <textarea
              className="min-h-[380px] w-full resize-y rounded-2xl border border-[color:var(--border)] bg-[color:var(--panel)] px-4 py-4 text-[15px] leading-7 outline-none transition-colors focus:border-[color:var(--accent)]"
              value={content}
              onChange={(e) => handleContentChange(e.target.value)}
              placeholder="今天发生了什么？支持 Markdown 文本…"
              disabled={isSaving}
            />
          </div>

          <div>
            <input
              className={inputClass}
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="标签（逗号分隔）"
              disabled={isSaving}
            />
            {tagSuggestions.length ? (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-[color:var(--muted)]">
                  常用标签
                </span>
                {tagSuggestions.map((tag) => {
                  const active = tags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-mono transition-colors ${
                        active
                          ? "border border-[color:var(--accent)] bg-[color:color-mix(in_srgb,var(--accent)_16%,transparent)] text-[color:var(--accent)]"
                          : "border border-[color:var(--border)] text-[color:var(--muted)] hover:border-[color:var(--accent)]"
                      }`}
                    >
                      #{tag}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-4 border-t border-[color:var(--border)] pt-3 text-[11px] text-[color:var(--muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles size={11} className="text-[color:var(--accent)]" />
              自动统计 · {chars} 字 · 约 {minutes} 分钟
            </span>
            {mode === "edit" && entry ? (
              <span className="inline-flex items-center gap-1.5">
                <Clock3 size={11} />
                创建于 {new Date(entry.createdAt).toLocaleString()} · 更新于{" "}
                {new Date(entry.updatedAt).toLocaleString()}
              </span>
            ) : null}
          </div>
        </section>

        {/* 右侧：自动预览与属性 */}
        <aside className="flex flex-col gap-5">
          <section className="card p-5">
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[color:var(--muted)]">
              <Sparkles size={12} className="text-[color:var(--accent)]" />
              自动预览
            </div>
            <div className="mt-4 flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[color:color-mix(in_srgb,var(--accent)_30%,var(--border))] bg-[linear-gradient(135deg,color-mix(in_srgb,var(--accent)_30%,transparent),color-mix(in_srgb,var(--accent-strong)_12%,transparent))] text-lg">
                {moodInfo?.emoji ?? "🪶"}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[color:var(--muted)]">
                  <span className="font-medium text-[color:var(--text)]">
                    {formatDiaryDate(date)}
                  </span>
                  {weatherInfo ? <span>{weatherInfo.emoji} {weatherInfo.label}</span> : null}
                  {moodInfo ? <span>{moodInfo.label}</span> : null}
                </div>
                <div className="mt-1.5 truncate text-sm font-semibold tracking-tight">
                  {title.trim() || "标题会随正文自动生成"}
                </div>
                <p className="mt-1.5 line-clamp-4 text-xs leading-6 text-[color:var(--muted)]">
                  {summary || "写几句正文，这里会自动生成摘要。"}
                </p>
                {tags.length ? (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {tags.map((tag) => (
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
            </div>
          </section>

          <section className="card p-5">
            <div className="text-xs font-medium text-[color:var(--muted)]">
              心情
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {MOODS.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setMood(mood === m.value ? "" : m.value)}
                  disabled={isSaving}
                  className={`rounded-full px-2.5 py-1.5 text-xs transition-all ${
                    mood === m.value
                      ? "border border-[color:var(--accent)] bg-[color:color-mix(in_srgb,var(--accent)_18%,transparent)] text-[color:var(--accent)]"
                      : "border border-[color:var(--border)] text-[color:var(--muted)] hover:border-[color:var(--accent)]"
                  }`}
                >
                  {m.emoji} {m.label}
                </button>
              ))}
            </div>

            <div className="mt-4 text-xs font-medium text-[color:var(--muted)]">
              天气
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {WEATHERS.map((w) => (
                <button
                  key={w.value}
                  type="button"
                  onClick={() => setWeather(weather === w.value ? "" : w.value)}
                  disabled={isSaving}
                  className={`rounded-full px-2.5 py-1.5 text-xs transition-all ${
                    weather === w.value
                      ? "border border-[color:var(--accent)] bg-[color:color-mix(in_srgb,var(--accent)_18%,transparent)] text-[color:var(--accent)]"
                      : "border border-[color:var(--border)] text-[color:var(--muted)] hover:border-[color:var(--accent)]"
                  }`}
                >
                  {w.emoji} {w.label}
                </button>
              ))}
            </div>
          </section>

          <section className="card p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[color:var(--muted)]">
              <span>照片</span>
              <span className="font-mono text-[10px]">
                {photos.length}/{MAX_PHOTOS}
              </span>
            </div>

            {photos.length ? (
              <div className="mt-3 grid grid-cols-3 gap-2">
                {photos.map((url, i) => (
                  <div key={url} className="group relative">
                    <Image
                      src={url}
                      alt={`照片 ${i + 1}`}
                      width={120}
                      height={120}
                      unoptimized
                      className="h-20 w-full cursor-pointer rounded-xl border border-[color:var(--border)] object-cover transition-opacity hover:opacity-80"
                      onClick={() => setLightboxUrl(url)}
                    />
                    <button
                      type="button"
                      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100"
                      onClick={() => removePhoto(i)}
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
            <div className="mt-2 text-[10px] text-[color:var(--muted)]">
              每张 ≤ 5MB，最多 {MAX_PHOTOS} 张。
            </div>
          </section>
        </aside>
      </main>

      {lightboxUrl ? (
        <div
          className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center bg-black/85 p-8 backdrop-blur-sm"
          onClick={() => setLightboxUrl(null)}
        >
          <Image
            src={lightboxUrl}
            alt="预览"
            width={1400}
            height={1400}
            unoptimized
            className="max-h-full max-w-full rounded-lg object-contain"
          />
          <button
            type="button"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-xl text-white transition-colors hover:bg-white/30"
            onClick={() => setLightboxUrl(null)}
            aria-label="关闭预览"
          >
            ×
          </button>
        </div>
      ) : null}
    </div>
  );
}
