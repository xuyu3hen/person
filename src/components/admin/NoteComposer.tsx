"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bold,
  CalendarDays,
  Code2,
  Eye,
  Heading2,
  ImagePlus,
  Italic,
  Link2,
  List,
  Loader2,
  Pencil,
  Quote,
} from "lucide-react";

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
  entryDate: string | null;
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

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function inlineMarkdown(value: string) {
  return value
    .replace(/`([^`]+)`/g, '<code class="mdCode">$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a class="mdLink" href="$2" target="_blank" rel="noreferrer">$1</a>'
    );
}

/** 轻量 Markdown 渲染：覆盖标题、列表、引用、代码块与行内样式 */
function renderMarkdown(source: string) {
  const lines = escapeHtml(source).split("\n");
  const html: string[] = [];
  let inCode = false;
  let inList = false;

  const closeList = () => {
    if (inList) {
      html.push("</ul>");
      inList = false;
    }
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (line.startsWith("```")) {
      closeList();
      html.push(inCode ? "</code></pre>" : '<pre class="mdPre"><code>');
      inCode = !inCode;
      continue;
    }
    if (inCode) {
      html.push(`${line}\n`);
      continue;
    }
    if (!line.trim()) {
      closeList();
      continue;
    }
    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      closeList();
      const level = heading[1].length + 1;
      html.push(`<h${level} class="mdH">${inlineMarkdown(heading[2])}</h${level}>`);
      continue;
    }
    if (/^>\s?/.test(line)) {
      closeList();
      html.push(`<blockquote class="mdQuote">${inlineMarkdown(line.replace(/^>\s?/, ""))}</blockquote>`);
      continue;
    }
    if (/^[-*+]\s+/.test(line)) {
      if (!inList) {
        html.push('<ul class="mdList">');
        inList = true;
      }
      html.push(`<li>${inlineMarkdown(line.replace(/^[-*+]\s+/, ""))}</li>`);
      continue;
    }
    closeList();
    html.push(`<p>${inlineMarkdown(line)}</p>`);
  }
  closeList();
  if (inCode) html.push("</code></pre>");
  return html.join("");
}

type Draft = {
  title: string;
  content: string;
  tagsText: string;
  savedAt: string;
};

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
  const draftKey = `admin-draft:${editingNote?.id ?? editingDiary?.id ?? "new"}`;

  const [title, setTitle] = useState(editingDiary?.title ?? editingNote?.title ?? "");
  const [content, setContent] = useState(
    editingDiary?.content ?? editingNote?.content ?? ""
  );
  const [tagsText, setTagsText] = useState(
    (editingDiary?.tags ?? editingNote?.tags ?? []).join(", ")
  );
  const [entryDate, setEntryDate] = useState(editingNote?.entryDate ?? "");
  const [diaryDate, setDiaryDate] = useState(
    editingDiary ? toYmd(editingDiary.date) : ""
  );
  const [mood, setMood] = useState(editingDiary?.mood ?? "");
  const [weather, setWeather] = useState(editingDiary?.weather ?? "");
  const [photos, setPhotos] = useState<string[]>(editingDiary?.photos ?? []);
  const [tagSuggestions, setTagSuggestions] = useState<string[]>([]);
  const [preview, setPreview] = useState(false);
  const [status, setStatus] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const saveRef = useRef<() => void>(() => undefined);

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

  // 打开时读取本地草稿
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(draftKey);
      if (!raw) {
        setDraft(null);
        return;
      }
      const parsed = JSON.parse(raw) as Draft;
      const sameAsEntry =
        parsed.title === (editingNote?.title ?? editingDiary?.title ?? "") &&
        parsed.content === (editingNote?.content ?? editingDiary?.content ?? "");
      setDraft(sameAsEntry ? null : parsed);
    } catch {
      setDraft(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey]);

  // 停止输入 800ms 后写入本地草稿
  useEffect(() => {
    if (!title.trim() && !content.trim() && !tagsText.trim()) return;
    const timer = setTimeout(() => {
      try {
        window.localStorage.setItem(
          draftKey,
          JSON.stringify({
            title,
            content,
            tagsText,
            savedAt: new Date().toISOString(),
          } satisfies Draft)
        );
      } catch {
        // 存储失败不影响写作
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [draftKey, title, content, tagsText]);

  const tags = useMemo(() => parseTags(tagsText), [tagsText]);
  const chars = content.replace(/\s/g, "").length;
  const lines = content ? content.split("\n").length : 0;

  const applyDraft = useCallback(() => {
    if (!draft) return;
    setTitle(draft.title);
    setContent(draft.content);
    setTagsText(draft.tagsText);
    setDraft(null);
    setStatus("已恢复本地草稿");
  }, [draft]);

  const discardDraft = useCallback(() => {
    try {
      window.localStorage.removeItem(draftKey);
    } catch {
      // ignore
    }
    setDraft(null);
  }, [draftKey]);

  const wrapSelection = useCallback((before: string, after = "", placeholder = "") => {
    const el = bodyRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || placeholder;
    const next = `${content.slice(0, start)}${before}${selected}${after}${content.slice(end)}`;
    setContent(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  }, [content]);

  const prefixLine = useCallback((prefix: string) => {
    const el = bodyRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const lineStart = content.lastIndexOf("\n", start - 1) + 1;
    const next = `${content.slice(0, lineStart)}${prefix}${content.slice(lineStart)}`;
    setContent(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length);
    });
  }, [content]);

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

  function clearDraftStorage() {
    try {
      window.localStorage.removeItem(draftKey);
    } catch {
      // ignore
    }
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
        clearDraftStorage();
        setStatus("已保存");
        onSaved({ kind, id: saved.id });
        return;
      }

      const payload = {
        title: title.trim(),
        content,
        visibility: kind === "article" ? "public" : "private",
        tags,
        entryDate: entryDate || null,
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
      clearDraftStorage();
      setStatus("已保存");
      onSaved({ kind, id: saved.id });
    } catch (e: unknown) {
      setStatus(`保存失败：${errorMessage(e)}`);
    } finally {
      setIsSaving(false);
    }
  }

  saveRef.current = save;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveRef.current();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function resetDraft() {
    setTitle("");
    setContent("");
    setTagsText("");
    setEntryDate("");
    setDiaryDate("");
    setMood("");
    setWeather("");
    setPhotos([]);
    setStatus("");
    setPreview(false);
    discardDraft();
    onReset();
  }

  const tools: { label: string; icon: React.ReactNode; run: () => void }[] = [
    { label: "二级标题", icon: <Heading2 size={14} />, run: () => prefixLine("## ") },
    { label: "加粗", icon: <Bold size={14} />, run: () => wrapSelection("**", "**", "加粗文字") },
    { label: "斜体", icon: <Italic size={14} />, run: () => wrapSelection("*", "*", "斜体文字") },
    { label: "引用", icon: <Quote size={14} />, run: () => prefixLine("> ") },
    { label: "列表", icon: <List size={14} />, run: () => prefixLine("- ") },
    { label: "代码", icon: <Code2 size={14} />, run: () => wrapSelection("`", "`", "code") },
    {
      label: "链接",
      icon: <Link2 size={14} />,
      run: () => wrapSelection("[", "](https://)", "链接文字"),
    },
  ];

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
          <div className="seg" role="group" aria-label="编辑或预览">
            <button
              type="button"
              aria-pressed={!preview}
              className={`segItem ${!preview ? "segItemActive" : ""}`}
              onClick={() => setPreview(false)}
            >
              <Pencil size={12} className="mr-1 inline" />
              编辑
            </button>
            <button
              type="button"
              aria-pressed={preview}
              className={`segItem ${preview ? "segItemActive" : ""}`}
              onClick={() => setPreview(true)}
            >
              <Eye size={12} className="mr-1 inline" />
              预览
            </button>
          </div>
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

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-[color:var(--muted)]">
        <span>{KIND_HINTS[kind]}</span>
        <span className="text-[color:var(--faint)]">Ctrl/Cmd + S 保存</span>
        {editingNote || editingDiary ? <span>正在编辑已有内容</span> : null}
      </div>

      {draft ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[color:var(--border)] bg-[color:var(--surface)] px-3 py-2 text-[11.5px] text-[color:var(--muted)]">
          <span>
            检测到本地草稿（{new Date(draft.savedAt).toLocaleString("zh-CN")}）
          </span>
          <span className="flex items-center gap-2">
            <button type="button" className="button" onClick={applyDraft}>
              恢复
            </button>
            <button type="button" className="button" onClick={discardDraft}>
              丢弃
            </button>
          </span>
        </div>
      ) : null}

      <input
        className="mt-6 w-full border-0 bg-transparent text-[clamp(1.5rem,3vw,2rem)] font-semibold tracking-[-0.03em] outline-none placeholder:text-[color:var(--faint)]"
        value={title}
        placeholder="标题"
        onChange={(e) => setTitle(e.target.value)}
        disabled={isSaving}
      />

      <div className="mt-3 flex flex-wrap items-center gap-1 border-y border-[color:var(--border)] py-2">
        {tools.map((tool) => (
          <button
            key={tool.label}
            type="button"
            className="flex h-7 w-7 items-center justify-center rounded-[4px] text-[color:var(--muted)] transition-colors hover:bg-[color:var(--surface)] hover:text-[color:var(--text)] disabled:opacity-40"
            onClick={tool.run}
            title={tool.label}
            aria-label={tool.label}
            disabled={isSaving || preview}
          >
            {tool.icon}
          </button>
        ))}
        <span className="ml-auto text-[11px] text-[color:var(--faint)]">支持 Markdown</span>
      </div>

      {preview ? (
        <div
          className="mdBody mt-4 min-h-[58vh] rounded-[6px] border border-[color:var(--border)] bg-[color:var(--panel)] p-5"
          dangerouslySetInnerHTML={{ __html: renderMarkdown(content) || "<p>还没有内容</p>" }}
        />
      ) : (
        <textarea
          ref={bodyRef}
          className="textarea mt-4 min-h-[58vh] resize-none text-[15px] leading-8"
          value={content}
          placeholder="开始写正文，支持 Markdown…"
          onChange={(e) => setContent(e.target.value)}
          disabled={isSaving}
        />
      )}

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
            <span className="input flex items-center gap-2 py-2">
              <CalendarDays size={13} className="text-[color:var(--muted)]" />
              <input
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="w-full bg-transparent text-[13px] outline-none"
                disabled={isSaving}
              />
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
        <span className="mono">
          {chars} 字 · {lines} 行 · 约 {Math.max(1, Math.round(chars / 400))} 分钟读完
        </span>
        <span className="text-[11.5px] text-[color:var(--muted)]">{status}</span>
      </div>
    </div>
  );
}
