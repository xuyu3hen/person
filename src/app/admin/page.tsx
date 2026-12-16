"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isToday,
  addMonths,
  subMonths,
} from "date-fns";
import { DailyChart } from "@/components/DailyChart";
import { BodyShapeTab } from "@/components/admin/BodyShapeTab";
import { DiaryComposer } from "@/components/admin/DiaryComposer";
import { PhotosTab } from "@/components/admin/PhotosTab";
import { SiteContentTab } from "@/components/admin/SiteContentTab";
import type { DiaryEntry } from "@/lib/diary";

import {
  ArrowLeft,
  Bot,
  Clock,
  Dumbbell,
  FileStack,
  FileText,
  HeartPulse,
  Images,
  LayoutDashboard,
  Layers3,
  LockKeyhole,
  NotebookPen,
  RefreshCw,
} from "lucide-react";

type NoteVisibility = "private" | "public";

type Note = {
  id: string;
  title: string;
  content: string;
  visibility: NoteVisibility;
  tags: string[];
  createdAt: string;
  updatedAt: string;
};

type Daily = {
  id: string;
  date: string;
  weight: number | null;
  masturbated: boolean;
  createdAt: string;
  updatedAt: string;
};

type Document = {
  id: string;
  title: string;
  type: string;
  fileUrl: string;
  createdAt: string;
  updatedAt: string;
};

type CaptureItem = {
  id: string;
  kind: "note" | "diary";
  title: string;
  content: string;
  tags: string[];
  meta: string;
  date: string;
  timestamp: string;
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

function safeYmd(value: string) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : format(d, "yyyy-MM-dd");
}

/** 优先采用接口返回的 ISO 日期，否则回退到时间戳，避免非标准日期串被误解析 */
function captureDate(value: string, fallback: string) {
  return /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : safeYmd(fallback);
}

function todayYmd() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatPrivateHabitLabel(value: boolean) {
  return value ? "已记录" : "未记录";
}

type AdminTab =
  | "timeline"
  | "site"
  | "notes"
  | "daily"
  | "private"
  | "bodyshape"
  | "photos"
  | "documents"
  | "chat";

export default function AdminPage() {
  const [checking, setChecking] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [status, setStatus] = useState<string>("");
  const [tab, setTab] = useState<AdminTab>("timeline");

  const [notes, setNotes] = useState<Note[]>([]);
  const [daily, setDaily] = useState<Daily | null>(null);
  const [dailyHistory, setDailyHistory] = useState<Daily[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [diaryEntries, setDiaryEntries] = useState<DiaryEntry[]>([]);

  const [loginPassword, setLoginPassword] = useState("");

  const [chatMessages, setChatMessages] = useState<{ role: string; content: string }[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);

  const [editingId, setEditingId] = useState<string>("");
  const [viewingId, setViewingId] = useState<string>("");
  const editingNote = useMemo(
    () => notes.find((n) => n.id === editingId) ?? null,
    [editingId, notes]
  );
  const viewingNote = useMemo(
    () => notes.find((n) => n.id === viewingId) ?? null,
    [viewingId, notes]
  );

  const [noteTitle, setNoteTitle] = useState("");
  const [noteVisibility, setNoteVisibility] = useState<NoteVisibility>(
    "private"
  );
  const [noteTags, setNoteTags] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [noteSearch, setNoteSearch] = useState("");
  const [noteCreatedAt, setNoteCreatedAt] = useState("");
  const [noteView, setNoteView] = useState<"list" | "calendar">("list");
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());
  const [captureKind, setCaptureKind] = useState<"all" | "note" | "diary">("all");
  const [diaryEditingId, setDiaryEditingId] = useState("");
  const [diaryComposing, setDiaryComposing] = useState(false);
  const deepLinkRef = useRef(false);
  const editingDiary = useMemo(
    () => diaryEntries.find((d) => d.id === diaryEditingId) ?? null,
    [diaryEditingId, diaryEntries]
  );

  const [dailyDate, setDailyDate] = useState(todayYmd());
  const [dailyWeight, setDailyWeight] = useState("");
  const [dailyMasturbated, setDailyMasturbated] = useState(false);

  const [docTitle, setDocTitle] = useState("");
  const [docType, setDocType] = useState("certificate");
  const [docFile, setDocFile] = useState<File | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const r = await api<{ ok: boolean }>("/api/admin/session");
        setAuthed(r.ok);
      } finally {
        setChecking(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!authed) return;
    refreshAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authed]);

  useEffect(() => {
    if (!authed) return;
    (async () => {
      setStatus("拉取记录...");
      try {
        const d = await api<Daily | null>(`/api/admin/dailies/?date=${dailyDate}`);
        setDaily(d);
        setStatus("已拉取");
      } catch (e: unknown) {
        setStatus(`拉取失败：${errorMessage(e)}`);
      }
    })();
  }, [dailyDate, authed]);

  useEffect(() => {
    if (daily) {
      setDailyWeight(daily.weight ? String(daily.weight) : "");
      setDailyMasturbated(daily.masturbated);
    } else {
      setDailyWeight("");
      setDailyMasturbated(false);
    }
  }, [daily]);

  useEffect(() => {
    if (!editingNote) return;
    setNoteTitle(editingNote.title);
    setNoteVisibility(editingNote.visibility);
    setNoteTags(editingNote.tags.join(", "));
    setNoteContent(editingNote.content);
    
    // Convert UTC created_at to local datetime-local format
    const d = new Date(editingNote.createdAt);
    if (!isNaN(d.getTime())) {
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      const hh = String(d.getHours()).padStart(2, "0");
      const min = String(d.getMinutes()).padStart(2, "0");
      setNoteCreatedAt(`${yyyy}-${mm}-${dd}T${hh}:${min}`);
    } else {
      setNoteCreatedAt("");
    }
  }, [editingNote]);

  useEffect(() => {
    if (!viewingId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setViewingId("");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [viewingId]);

  function applyDeepLink(entries: DiaryEntry[]) {
    if (deepLinkRef.current) return;
    deepLinkRef.current = true;
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab");
    if (
      tabParam === "timeline" ||
      tabParam === "site" ||
      tabParam === "notes" ||
      tabParam === "daily" ||
      tabParam === "private" ||
      tabParam === "bodyshape" ||
      tabParam === "photos" ||
      tabParam === "documents" ||
      tabParam === "chat"
    ) {
      setTab(tabParam);
    }
    const type = params.get("type");
    const id = params.get("id");
    if (type !== "diary" && !id) return;
    setCaptureKind("diary");
    if (id && entries.some((entry) => entry.id === id)) {
      setDiaryComposing(false);
      setDiaryEditingId(id);
      return;
    }
    if (!id) setDiaryComposing(true);
  }

  async function refreshAll() {
    setStatus("同步中…");
    try {
      const [ns, d, dh, docs] = await Promise.all([
        api<Note[]>("/api/admin/notes/"),
        api<Daily | null>(`/api/admin/dailies/?date=${dailyDate}`),
        api<Daily[]>("/api/admin/dailies/?date=all"),
        api<Document[]>("/api/admin/documents/"),
      ]);
      setNotes(ns);
      setDaily(d);
      setDailyHistory(dh);
      setDocuments(docs);
      const diary = await api<DiaryEntry[]>("/api/admin/diary/?limit=50").catch(
        () => [] as DiaryEntry[]
      );
      setDiaryEntries(diary);
      applyDeepLink(diary);
      setStatus("已同步");
    } catch (e: unknown) {
      setStatus(`同步失败：${errorMessage(e)}`);
    }
  }

  const captureItems = useMemo<CaptureItem[]>(() => {
    const noteItems: CaptureItem[] = notes.map((n) => ({
      id: n.id,
      kind: "note",
      title: n.title || "未命名",
      content: n.content,
      tags: n.tags,
      meta: n.visibility === "public" ? "可展示" : "私有",
      date: safeYmd(n.createdAt),
      timestamp: n.createdAt,
    }));
    const diaryItems: CaptureItem[] = diaryEntries.map((d) => {
      const date = captureDate(d.date, d.createdAt);
      return {
        id: d.id,
        kind: "diary" as const,
        title: d.title || "未命名",
        content: d.content,
        tags: d.tags,
        meta: date,
        date,
        timestamp: d.createdAt,
      };
    });
    const merged =
      captureKind === "all"
        ? [...noteItems, ...diaryItems]
        : (captureKind === "note" ? noteItems : diaryItems);
    const query = noteSearch.trim().toLowerCase();
    const searched = query
      ? merged.filter(
          (item) =>
            item.title.toLowerCase().includes(query) ||
            item.content.toLowerCase().includes(query) ||
            item.tags.some((t) => t.toLowerCase().includes(query))
        )
      : merged;
    return [...searched].sort((a, b) =>
      a.date === b.date
        ? a.timestamp < b.timestamp
          ? 1
          : -1
        : a.date < b.date
          ? 1
          : -1
    );
  }, [notes, diaryEntries, captureKind, noteSearch]);

  const captureByDate = useMemo(() => {
    const map: Record<string, CaptureItem[]> = {};
    captureItems.forEach((item) => {
      const bucket = map[item.date];
      if (bucket) {
        bucket.push(item);
      } else {
        map[item.date] = [item];
      }
    });
    return map;
  }, [captureItems]);

  const timelineEntries = useMemo(() => {
    const items: {
      id: string;
      kind: string;
      title: string;
      meta: string;
      timestamp: string;
      tab: AdminTab;
      noteId?: string;
      diaryId?: string;
      dailyDate?: string;
    }[] = [
      ...notes.map((n) => ({
        id: `note-${n.id}`,
        kind: "笔记",
        title: n.title,
        meta: n.tags.length ? n.tags.join(" · ") : n.visibility,
        timestamp: n.createdAt,
        tab: "notes" as const,
        noteId: n.id,
      })),
      ...diaryEntries.map((entry) => ({
        id: `diary-${entry.id}`,
        kind: "日记",
        title: entry.title,
        meta: captureDate(entry.date, entry.createdAt),
        timestamp: entry.createdAt,
        tab: "notes" as const,
        diaryId: entry.id,
      })),
      ...dailyHistory.map((item) => ({
        id: `daily-${item.id}`,
        kind: "体重记录",
        title: item.weight !== null ? `${item.weight} kg` : "未记录体重",
        meta: item.date,
        timestamp: item.createdAt,
        tab: "daily" as const,
        dailyDate: item.date,
      })),
      ...documents.map((doc) => ({
        id: `doc-${doc.id}`,
        kind: "文档",
        title: doc.title,
        meta: doc.type,
        timestamp: doc.createdAt,
        tab: "documents" as const,
      })),
    ];
    return items
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      )
      .slice(0, 50);
  }, [notes, diaryEntries, dailyHistory, documents]);

  function openTimelineItem(item: (typeof timelineEntries)[number]) {
    setTab(item.tab);
    if (item.noteId) {
      setCaptureKind("all");
      setDiaryComposing(false);
      setDiaryEditingId("");
      setEditingId("");
      setViewingId(item.noteId);
      return;
    }
    if (item.diaryId) {
      setCaptureKind("diary");
      setDiaryComposing(false);
      setViewingId("");
      setEditingId("");
      setDiaryEditingId(item.diaryId);
      return;
    }
    if (item.dailyDate) {
      setDailyDate(item.dailyDate);
    }
  }

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(calendarMonth));
    const end = endOfWeek(endOfMonth(calendarMonth));
    return eachDayOfInterval({ start, end });
  }, [calendarMonth]);

  async function onLogin() {
    setStatus("登录中…");
    try {
      await api("/api/admin/login/", {
        method: "POST",
        body: JSON.stringify({ password: loginPassword }),
      });
      setAuthed(true);
      setLoginPassword("");
      setStatus("登录成功");
    } catch (e: unknown) {
      setStatus(`登录失败：${errorMessage(e)}`);
    }
  }

  async function onLogout() {
    try {
      await api("/api/admin/logout/", { method: "POST" });
    } finally {
      setAuthed(false);
      setNotes([]);
      setEditingId("");
      setViewingId("");
      setDaily(null);
      setDailyHistory([]);
      setStatus("已退出");
    }
  }

  async function saveNote() {
    if (isSavingNote) return;
    setIsSavingNote(true);
    setStatus("保存中…");
    try {
      const payload = {
        title: noteTitle,
        content: noteContent,
        visibility: noteVisibility,
        tags: noteTags
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        createdAt: noteCreatedAt ? new Date(noteCreatedAt).toISOString() : undefined,
      };
      if (editingId) {
        await api(`/api/admin/notes/${encodeURIComponent(editingId)}/`,
          {
            method: "PUT",
            body: JSON.stringify(payload),
          }
        );
      } else {
        await api("/api/admin/notes/", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      setEditingId("");
      setNoteTitle("");
      setNoteVisibility("private");
      setNoteTags("");
      setNoteContent("");
      setNoteCreatedAt("");
      await refreshAll();
      setStatus("已保存");
    } catch (e: unknown) {
      setStatus(`保存失败：${errorMessage(e)}`);
    } finally {
      setIsSavingNote(false);
    }
  }

  function openCaptureItem(item: CaptureItem) {
    if (item.kind === "note") {
      setDiaryEditingId("");
      setDiaryComposing(false);
      setEditingId("");
      setViewingId(item.id);
      return;
    }
    setViewingId("");
    setEditingId("");
    setDiaryComposing(false);
    setDiaryEditingId(item.id);
  }

  function editCaptureItem(item: CaptureItem) {
    if (item.kind === "note") {
      setDiaryEditingId("");
      setDiaryComposing(false);
      setViewingId("");
      setEditingId(item.id);
      return;
    }
    setViewingId("");
    setEditingId("");
    setDiaryComposing(false);
    setDiaryEditingId(item.id);
  }

  async function deleteCaptureItem(item: CaptureItem) {
    if (item.kind === "note") {
      await deleteNote(item.id);
      return;
    }
    if (!confirm("确定删除这篇日记？")) return;
    setStatus("删除中…");
    try {
      await api(`/api/admin/diary/${encodeURIComponent(item.id)}/`, {
        method: "DELETE",
      });
      if (diaryEditingId === item.id) setDiaryEditingId("");
      await refreshAll();
      setStatus("已删除");
    } catch (e: unknown) {
      setStatus(`删除失败：${errorMessage(e)}`);
    }
  }

  async function deleteNote(id: string) {
    if (!confirm("确定删除这条笔记？")) return;
    setStatus("删除中…");
    try {
      await api(`/api/admin/notes/${encodeURIComponent(id)}/`, {
        method: "DELETE",
      });
      if (editingId === id) {
        setEditingId("");
        setNoteTitle("");
        setNoteVisibility("private");
        setNoteTags("");
        setNoteContent("");
        setNoteCreatedAt("");
      }
      if (viewingId === id) {
        setViewingId("");
      }
      await refreshAll();
      setStatus("已删除");
    } catch (e: unknown) {
      setStatus(`删除失败：${errorMessage(e)}`);
    }
  }

  const [isSavingDaily, setIsSavingDaily] = useState(false);
  const [isSavingNote, setIsSavingNote] = useState(false);

  const [dailyViewMode, setDailyViewMode] = useState<"list" | "calendar">("list");

  function exportDailyMarkdown() {
    const lines = ["# 每日记录导出\n"];
    dailyHistory.forEach(h => {
      lines.push(`## ${h.date}`);
      lines.push(`- 体重: ${h.weight !== null ? h.weight + ' kg' : '未记录'}`);
      lines.push("");
    });
    
    const blob = new Blob([lines.join("\n")], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `journal-dailies-${todayYmd()}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function saveDaily() {
    if (isSavingDaily) return;
    setIsSavingDaily(true);
    setStatus("保存中…");
    try {
      await api(`/api/admin/dailies/`, {
        method: "POST",
        body: JSON.stringify({
          date: dailyDate,
          weight: dailyWeight ? Number(dailyWeight) : null,
          masturbated: dailyMasturbated,
        }),
      });
      await refreshAll();
      setStatus(`${dailyDate} 数据已保存`);
    } catch (e: unknown) {
      setStatus(`保存失败：${errorMessage(e)}`);
    } finally {
      setIsSavingDaily(false);
    }
  }

  const [isUploadingDoc, setIsUploadingDoc] = useState(false);

  async function saveDocument() {
    if (!docTitle.trim() || !docFile) {
      setStatus("请填写标题并选择文件");
      return;
    }
    if (isUploadingDoc) return;
    setIsUploadingDoc(true);
    setStatus("上传中…");
    try {
      // 1. Upload file to Vercel Blob
      const formData = new FormData();
      formData.append("file", docFile);
      const uploadRes = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) {
        throw new Error(uploadData.error || "上传失败");
      }

      // 2. Save document record to DB
      await api("/api/admin/documents/", {
        method: "POST",
        body: JSON.stringify({
          id: String(Date.now()),
          title: docTitle,
          type: docType,
          fileUrl: uploadData.url,
        }),
      });

      setDocTitle("");
      setDocFile(null);
      await refreshAll();
      setStatus("文档已保存");
    } catch (e: unknown) {
      setStatus(`保存失败：${errorMessage(e)}`);
    } finally {
      setIsUploadingDoc(false);
    }
  }

  async function deleteDocument(id: string) {
    if (!confirm("确定删除此文档？")) return;
    setStatus("删除中…");
    try {
      await api(`/api/admin/documents/${encodeURIComponent(id)}/`, {
        method: "DELETE",
      });
      await refreshAll();
      setStatus("文档已删除");
    } catch (e: unknown) {
      setStatus(`删除失败：${errorMessage(e)}`);
    }
  }

  async function sendChatMessage() {
    if (!chatInput.trim() || isChatLoading) return;
    const newMessages = [...chatMessages, { role: "user", content: chatInput }];
    setChatMessages(newMessages);
    setChatInput("");
    setIsChatLoading(true);
    setStatus("发送中...");
    try {
      const data = await api<{ choices: { message: { role: string; content: string } }[] }>("/api/admin/chat/", {
        method: "POST",
        body: JSON.stringify({ messages: newMessages }),
      });
      const assistantMessage = data.choices?.[0]?.message;
      if (assistantMessage) {
        setChatMessages([...newMessages, assistantMessage]);
      }
      setStatus("已回复");
    } catch (e: unknown) {
      setStatus(`问答失败：${errorMessage(e)}`);
    } finally {
      setIsChatLoading(false);
    }
  }

  if (checking) {
    return (
      <div className="appShell container py-16">
        <div className="card p-6 text-[13px] text-[color:var(--muted)]">加载中…</div>
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="appShell flex min-h-screen items-center justify-center px-5 py-16">
        <div className="w-full max-w-sm">
          <div className="flex items-center justify-between">
            <div className="pageMeta">Private Console</div>
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-[11.5px] text-[color:var(--muted)] transition-colors hover:text-[color:var(--text)]"
            >
              <ArrowLeft size={12} />
              返回前台
            </Link>
          </div>
          <div className="card mt-4 p-7">
            <h1 className="text-[19px] font-semibold tracking-[-0.02em]">日记后台</h1>
            <p className="mt-2 text-[12.5px] leading-6 text-[color:var(--muted)]">
              请输入后台密码（环境变量 `ADMIN_PASSWORD`）。
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <label className="label" htmlFor="admin-password">
                后台密码
              </label>
              <input
                id="admin-password"
                className="input"
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="后台密码"
                onKeyDown={(e) => {
                  if (e.key === "Enter") onLogin();
                }}
              />
              <button className="button buttonPrimary w-full" onClick={onLogin}>
                登录
              </button>
            </div>
            {status ? (
              <div className="mt-4 text-[12px] text-[color:var(--muted)]">
                {status}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  const navGroups: {
    title: string;
    items: {
      id: string;
      label: string;
      icon: typeof LayoutDashboard;
    }[];
  }[] = [
    {
      title: "Overview",
      items: [{ id: "timeline", label: "时间流", icon: Clock }],
    },
    {
      title: "Brand",
      items: [{ id: "site", label: "站点内容", icon: Layers3 }],
    },
    {
      title: "Capture",
      items: [{ id: "notes", label: "笔记", icon: NotebookPen }],
    },
    {
      title: "Signals",
      items: [
        { id: "daily", label: "每日记录", icon: HeartPulse },
        { id: "private", label: "私密记录", icon: LockKeyhole },
        { id: "bodyshape", label: "体型记录", icon: Dumbbell },
      ],
    },
    {
      title: "Assets",
      items: [
        { id: "photos", label: "相册", icon: Images },
        { id: "documents", label: "简历与证书", icon: FileText },
        { id: "chat", label: "AI 助手", icon: Bot },
      ],
    },
  ];

  return (
    <div className="appShell min-h-screen lg:flex">
      {/* Left Sidebar */}
      <aside className="z-20 flex flex-col gap-5 border-b border-[color:var(--border)] bg-[color:var(--panel)] px-4 py-5 lg:fixed lg:inset-y-0 lg:left-0 lg:w-[220px] lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <div className="flex items-baseline justify-between">
          <div>
            <div className="pageMeta">Workspace</div>
            <div className="mt-1 flex items-center gap-1.5 text-[14px] font-semibold tracking-tight">
              <LayoutDashboard size={14} className="text-[color:var(--muted)]" />
              <span>控制台</span>
            </div>
          </div>
          <span className="mono">Solo OS</span>
        </div>
        <nav className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 lg:flex lg:flex-col lg:gap-5">
          {navGroups.map((group) => (
            <div key={group.title} className="flex flex-col gap-1">
              <div className="px-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[color:var(--faint)]">
                {group.title}
              </div>
              <div className="flex flex-col">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  const className = `flex items-center gap-2.5 border-l-2 py-1.5 pl-2.5 pr-2 text-left text-[12.5px] transition-colors ${
                    active
                      ? "border-[color:var(--accent)] bg-[color:var(--surface)] text-[color:var(--text)]"
                      : "border-transparent text-[color:var(--muted)] hover:bg-[color:var(--surface)] hover:text-[color:var(--text)]"
                  }`;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-current={active ? "page" : undefined}
                      className={className}
                      onClick={() => setTab(item.id as AdminTab)}
                    >
                      <Icon size={15} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-2 border-t border-[color:var(--border)] pt-4">
          <div className="pageMeta flex items-center gap-1.5">
            <FileStack size={12} />
            System Status
          </div>
          <div className="min-h-[32px] text-[11.5px] leading-5 text-[color:var(--muted)]">
            {status}
          </div>
          <button className="button w-full" onClick={refreshAll}>
            <RefreshCw size={13} />
            同步数据
          </button>
          <Link
            href="/"
            className="button flex w-full items-center justify-center gap-1.5"
          >
            <ArrowLeft size={13} />
            返回前台
          </Link>
          <button className="button w-full" onClick={onLogout}>
            退出登录
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 px-5 pb-16 pt-7 sm:px-7 lg:ml-[220px] lg:px-10">
        <div className="mx-auto max-w-[1100px]">
          <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="pageMeta">Private Command Deck</div>
              <h1 className="mt-2 text-[24px] font-semibold tracking-[-0.02em]">
                Solo Builder Console
              </h1>
            </div>
            <div className="mono shrink-0">
              当前模块：
              {navGroups
                .flatMap((group) => group.items)
                .find((item) => item.id === tab)?.label ?? "时间流"}
            </div>
          </div>

          {tab === "timeline" && (
            <div className="card p-5">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <div className="text-[13px] font-semibold tracking-tight">时间流</div>
                  <div className="mt-1 text-[11.5px] text-[color:var(--muted)]">
                    按时间倒序汇总笔记、日记、体重记录与文档，点击可直接进入对应条目。
                  </div>
                </div>
                <div className="mono">共 {timelineEntries.length} 条</div>
              </div>

              <div className="mt-4 flex flex-col">
                {timelineEntries.length ? (
                  timelineEntries.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="flex flex-col gap-1 border-t border-[color:var(--border)] px-2 py-3 text-left transition-colors first:border-t-0 first:pt-0 hover:bg-[color:var(--surface)]"
                      onClick={() => openTimelineItem(item)}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="badge shrink-0">{item.kind}</span>
                        <span className="truncate text-[13px] font-medium">
                          {item.title || "未命名"}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-[color:var(--muted)]">
                        <span>{item.meta}</span>
                        <span>
                          {new Date(item.timestamp).toLocaleString("zh-CN", {
                            month: "2-digit",
                            day: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="py-4 text-center text-[12px] text-[color:var(--muted)]">
                    还没有填写内容。
                  </div>
                )}
              </div>
            </div>
          )}

        {tab === "notes" && (
          <div
            className={`grid grid-cols-1 gap-4 ${
              noteView === "calendar"
                ? "lg:grid-cols-[1.25fr_1fr]"
                : "lg:grid-cols-[1fr_1.5fr]"
            }`}
          >
            <div className="card flex flex-col gap-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[13px] font-semibold tracking-tight">内容列表</div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="seg" role="group" aria-label="内容类型筛选">
                    {([
                      { key: "all", label: "全部" },
                      { key: "note", label: "笔记" },
                      { key: "diary", label: "日记" },
                    ] as const).map((option) => (
                      <button
                        key={option.key}
                        type="button"
                        aria-pressed={captureKind === option.key}
                        className={`segItem ${captureKind === option.key ? "segItemActive" : ""}`}
                        onClick={() => setCaptureKind(option.key)}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                  <div className="seg" role="group" aria-label="视图切换">
                    <button
                      type="button"
                      aria-pressed={noteView === "list"}
                      className={`segItem ${noteView === "list" ? "segItemActive" : ""}`}
                      onClick={() => setNoteView("list")}
                    >
                      列表
                    </button>
                    <button
                      type="button"
                      aria-pressed={noteView === "calendar"}
                      className={`segItem ${noteView === "calendar" ? "segItemActive" : ""}`}
                      onClick={() => setNoteView("calendar")}
                    >
                      日历
                    </button>
                  </div>
                </div>
              </div>
              
              {noteView === "list" ? (
                <>
                  <input
                    className="input"
                    placeholder="搜索笔记与日记 (标题/内容/标签)..."
                    value={noteSearch}
                    onChange={(e) => setNoteSearch(e.target.value)}
                  />
                  <div className="no-scrollbar flex max-h-[70vh] flex-col gap-2 overflow-y-auto pr-1">
                    {captureItems.length ? (
                      captureItems.map((item) => {
                        const active =
                          item.kind === "note"
                            ? viewingId === item.id || editingId === item.id
                            : diaryEditingId === item.id || (diaryComposing && !diaryEditingId);
                        return (
                          <div
                            key={`${item.kind}-${item.id}`}
                            className={`cursor-pointer rounded-[6px] border bg-[color:var(--panel)] p-4 transition-colors hover:border-[color:var(--border-strong)] ${active ? "border-[color:var(--accent)]" : "border-[color:var(--border)]"}`}
                            role="button"
                            tabIndex={0}
                            onClick={() => openCaptureItem(item)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                openCaptureItem(item);
                              }
                            }}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="badge shrink-0">
                                    {item.kind === "note" ? "笔记" : "日记"}
                                  </span>
                                  <span className="truncate text-[13px] font-medium tracking-tight">
                                    {item.title}
                                  </span>
                                </div>
                                <div className="mt-1 font-mono text-[10.5px] text-[color:var(--muted)]">
                                  {item.meta} · {new Date(item.timestamp).toLocaleString()}
                                </div>
                                {item.tags.length ? (
                                  <div className="mt-2 flex flex-wrap gap-1.5">
                                    {item.tags.map((t) => (
                                      <span key={t} className="tag">
                                        {t}
                                      </span>
                                    ))}
                                  </div>
                                ) : null}
                              </div>
                              <div className="flex flex-col gap-1.5 whitespace-nowrap">
                                <button
                                  type="button"
                                  className="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    editCaptureItem(item);
                                  }}
                                >
                                  编辑
                                </button>
                                <button
                                  type="button"
                                  className="button buttonDanger"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void deleteCaptureItem(item);
                                  }}
                                >
                                  删除
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="empty">暂无内容</div>
                    )}
                  </div>
                </>
              ) : (
                <div className="mt-2 flex h-[75vh] min-h-[700px] flex-1 flex-col overflow-hidden">
                  <div className="mb-5 flex items-center justify-between">
                    <button
                      className="button"
                      onClick={() => setCalendarMonth((m) => subMonths(m, 1))}
                    >
                      &lt; 上一月
                    </button>
                    <div className="text-[13.5px] font-medium tracking-tight">
                      {format(calendarMonth, "yyyy年 MM月")}
                    </div>
                    <button
                      className="button"
                      onClick={() => setCalendarMonth((m) => addMonths(m, 1))}
                    >
                      下一月 &gt;
                    </button>
                  </div>
      
                  <div className="mb-2 grid grid-cols-7 gap-2 text-center font-mono text-[10.5px] uppercase tracking-[0.1em] text-[color:var(--faint)]">
                    {["周日", "周一", "周二", "周三", "周四", "周五", "周六"].map((d) => (
                      <div key={d} className="py-2">{d}</div>
                    ))}
                  </div>
      
                  <div className="no-scrollbar grid flex-1 auto-rows-fr grid-cols-7 gap-2 overflow-y-auto pb-4">
                    {calendarDays.map((day) => {
                      const dStr = format(day, "yyyy-MM-dd");
                      const dayItems = captureByDate[dStr] || [];
                      const isCurMonth = isSameMonth(day, calendarMonth);
                      const isTodayDay = isToday(day);
      
                      return (
                        <div
                          key={dStr}
                          className={`flex min-h-[112px] cursor-pointer flex-col overflow-hidden rounded-[6px] border p-2.5 transition-colors ${
                            isCurMonth
                              ? "border-[color:var(--border)] bg-[color:var(--panel)] hover:border-[color:var(--border-strong)]"
                              : "border-transparent opacity-40"
                          } ${isTodayDay ? "border-[color:var(--accent)]" : ""}`}
                          onClick={() => {
                            const now = new Date();
                            day.setHours(now.getHours(), now.getMinutes());
                            setNoteCreatedAt(format(day, "yyyy-MM-dd'T'HH:mm"));
                            setEditingId("");
                            setNoteTitle("");
                            setNoteContent("");
                            setNoteTags("");
                            setNoteVisibility("private");
                            setViewingId("");
                            setDiaryEditingId("");
                            setDiaryComposing(false);
                          }}
                        >
                          <div
                            className={`mb-2 text-right font-mono text-[11px] ${
                              isTodayDay ? "text-[color:var(--accent)]" : "text-[color:var(--muted)]"
                            }`}
                          >
                            {format(day, "d")}
                          </div>
                          <div className="no-scrollbar flex flex-col gap-1 overflow-y-auto">
                            {dayItems.map((item) => (
                              <div
                                key={`${item.kind}-${item.id}`}
                                className="w-full truncate rounded-[3px] bg-[color:var(--surface)] px-1.5 py-0.5 text-[10.5px] leading-4 text-[color:var(--muted)] transition-colors hover:text-[color:var(--text)]"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openCaptureItem(item);
                                }}
                                title={item.title}
                              >
                                <span className="mr-1 font-mono text-[9px] uppercase text-[color:var(--faint)]">
                                  {item.kind === "note" ? "N" : "D"}
                                </span>
                                {item.title}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {diaryComposing || diaryEditingId ? (
              <DiaryComposer
                key={diaryEditingId || "new-diary"}
                entry={editingDiary}
                onSaved={(saved) => {
                  setDiaryComposing(false);
                  setDiaryEditingId(saved.id);
                  void refreshAll();
                }}
                onDeleted={() => {
                  setDiaryEditingId("");
                  setDiaryComposing(false);
                  void refreshAll();
                }}
                onCancel={() => {
                  setDiaryEditingId("");
                  setDiaryComposing(false);
                }}
              />
            ) : viewingNote ? (
              <div className="card p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[13px] font-semibold tracking-tight">
                    查看笔记
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      className="button"
                      onClick={() => {
                        setEditingId(viewingNote.id);
                        setViewingId("");
                      }}
                    >
                      编辑
                    </button>
                    <button
                      className="button"
                      onClick={() => {
                        setEditingId("");
                        setNoteTitle("");
                        setNoteVisibility("public");
                        setNoteTags("");
                        setNoteContent("");
                        setViewingId("");
                        setNoteCreatedAt("");
                      }}
                      disabled={isSavingNote}
                    >
                      新增文章
                    </button>
                    <button className="button" onClick={() => setViewingId("")} disabled={isSavingNote}>
                      关闭
                    </button>
                  </div>
                </div>
                <div className="sr-only">{viewingNote.title}</div>
                <div className="mt-4 max-h-[70vh] overflow-y-auto rounded-[6px] border border-[color:var(--border)] bg-[color:var(--panel)] p-4">
                  <pre className="whitespace-pre-wrap break-words font-sans text-[14px] leading-[1.8]">
                    {viewingNote.content}
                  </pre>
                </div>
              </div>
            ) : (
              <div className="card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="text-[13px] font-semibold tracking-tight">
                      {editingId ? "编辑笔记" : noteVisibility === "public" ? "新建文章" : "新建笔记"}
                    </div>
                    {!editingId ? (
                      <button
                        type="button"
                        className="button"
                        onClick={() => {
                          setEditingId("");
                          setViewingId("");
                          setDiaryEditingId("");
                          setDiaryComposing(true);
                        }}
                      >
                        写日记
                      </button>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      className="button buttonPrimary"
                      onClick={saveNote}
                      disabled={isSavingNote}
                    >
                      {isSavingNote ? "保存中..." : "保存"}
                    </button>
                    {editingId && (
                      <button
                        className="button"
                        onClick={() => {
                          setEditingId("");
                          setNoteTitle("");
                          setNoteVisibility("private");
                          setNoteTags("");
                          setNoteContent("");
                          setNoteCreatedAt("");
                        }}
                        disabled={isSavingNote}
                      >
                        取消编辑
                      </button>
                    )}
                  </div>
                </div>
                {editingNote ? (
                  <div className="mono mt-2">
                    创建于 {new Date(editingNote.createdAt).toLocaleString()} · 更新于{" "}
                    {new Date(editingNote.updatedAt).toLocaleString()}
                  </div>
                ) : (
                  <div className="mt-2 text-[11.5px] text-[color:var(--muted)]">
                    选择私有或可展示（public）。
                  </div>
                )}

                <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto_auto]">
                  <input
                    className="input"
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                    placeholder="标题"
                    disabled={isSavingNote}
                  />
                  <input
                    type="datetime-local"
                    className="input min-w-[200px]"
                    value={noteCreatedAt}
                    onChange={(e) => setNoteCreatedAt(e.target.value)}
                    disabled={isSavingNote}
                  />
                  <select
                    className="select"
                    value={noteVisibility}
                    onChange={(e) =>
                      setNoteVisibility(e.target.value as NoteVisibility)
                    }
                    disabled={isSavingNote}
                  >
                    <option value="private">私有</option>
                    <option value="public">可展示</option>
                </select>
                <input
                  className="input md:col-span-3"
                  value={noteTags}
                  onChange={(e) => setNoteTags(e.target.value)}
                  placeholder="标签（逗号分隔）"
                  disabled={isSavingNote}
                />
                </div>

                <div className="mt-3 flex flex-col gap-3">
                  <textarea
                    className="textarea min-h-[400px]"
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    placeholder="内容（支持 Markdown 文本）…"
                  />
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    className="button"
                    onClick={() => {
                      setEditingId("");
                      setNoteTitle("");
                      setNoteVisibility("private");
                      setNoteTags("");
                      setNoteContent("");
                      setNoteCreatedAt("");
                    }}
                    disabled={isSavingNote}
                  >
                    清空
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "daily" && (
          <div className="card flex flex-col gap-5 p-6">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div className="text-[13px] font-semibold tracking-tight">每日记录</div>
              <input
                type="date"
                max={todayYmd()}
                className="input w-auto"
                value={dailyDate}
                onChange={(e) => {
                  if (e.target.value > todayYmd()) {
                    alert("不能录入未来日期的记录！");
                    return;
                  }
                  setDailyDate(e.target.value);
                }}
              />
            </div>
            
            <div className="field max-w-xs">
              <label className="label">体重 (kg)</label>
              <input
                className="input"
                type="number"
                step="0.1"
                placeholder="例如：65.5"
                value={dailyWeight}
                onChange={(e) => setDailyWeight(e.target.value)}
              />
            </div>

            <div className="flex gap-3">
              <button className="button buttonPrimary" onClick={saveDaily} disabled={isSavingDaily}>
                {isSavingDaily ? "保存中..." : `保存 ${dailyDate} 的记录`}
              </button>
            </div>

            <hr className="divider my-1" />
            <div className="text-[12px] font-medium text-[color:var(--muted)]">数据可视化</div>
            <div className="panelInset p-4">
              <DailyChart data={dailyHistory} />
            </div>

            <hr className="divider my-1" />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-[12px] font-medium text-[color:var(--muted)]">历史记录</div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="seg" role="group" aria-label="历史记录视图切换">
                  <button
                    type="button"
                    aria-pressed={dailyViewMode === "list"}
                    className={`segItem ${dailyViewMode === "list" ? "segItemActive" : ""}`}
                    onClick={() => setDailyViewMode("list")}
                  >
                    列表
                  </button>
                  <button
                    type="button"
                    aria-pressed={dailyViewMode === "calendar"}
                    className={`segItem ${dailyViewMode === "calendar" ? "segItemActive" : ""}`}
                    onClick={() => setDailyViewMode("calendar")}
                  >
                    日历
                  </button>
                </div>
                <button
                  className="button"
                  onClick={exportDailyMarkdown}
                  title="导出为 Markdown"
                >
                  ↓ 导出 MD
                </button>
              </div>
            </div>
            
            {dailyViewMode === "list" ? (
              <div className="flex flex-col">
                {dailyHistory.length > 0 ? (
                  dailyHistory.map((h) => (
                    <div key={h.id} className="flex items-center justify-between border-t border-[color:var(--border)] py-3 first:border-t-0 first:pt-0">
                      <div className="mono">{h.date}</div>
                      <div className="text-[13px]">
                        {h.weight !== null ? `${h.weight} kg` : "体重未记录"}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="empty">暂无历史记录</div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-7 gap-1.5">
                {["日", "一", "二", "三", "四", "五", "六"].map(day => (
                  <div key={day} className="pb-2 text-center font-mono text-[10px] uppercase tracking-[0.1em] text-[color:var(--faint)]">{day}</div>
                ))}
                {/* 简易日历视图，仅填充最近记录的占位格 */}
                {Array.from({ length: new Date(dailyDate).getDay() }).map((_, i) => (
                  <div key={`empty-${i}`} className="p-2 opacity-0" />
                ))}
                {dailyHistory.slice(0, 31).reverse().map((h) => (
                  <div 
                    key={h.id} 
                    title={`${h.date}\n体重: ${h.weight || '-'}`}
                    onClick={() => setDailyDate(h.date)}
                    className={`flex aspect-square cursor-pointer flex-col items-center justify-center rounded-[4px] border p-1 text-[11px] transition-colors
                      ${h.date === dailyDate ? 'border-[color:var(--accent)] bg-[color:var(--surface)]' : 'border-[color:var(--border)] hover:border-[color:var(--border-strong)]'}
                    `}
                  >
                    <span className="mb-1 font-mono text-[10px] text-[color:var(--faint)]">{h.date.slice(8, 10)}</span>
                    <span>{h.weight !== null ? `${h.weight}` : "-"}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "private" && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[0.95fr_1.05fr]">
            <div className="card flex flex-col gap-5 p-6">
              <div className="text-[13px] font-semibold tracking-tight">私密记录</div>
              <div className="text-[12.5px] leading-6 text-[color:var(--muted)]">
                这部分已从主界面拆出，用于记录更私密的个人状态，避免在“每日记录”里直接出现敏感提问。
              </div>
              <div className="field">
                <label className="label">日期</label>
                <input
                  type="date"
                  max={todayYmd()}
                  className="input"
                  value={dailyDate}
                  onChange={(e) => {
                    if (e.target.value > todayYmd()) {
                      alert("不能录入未来日期的记录！");
                      return;
                    }
                    setDailyDate(e.target.value);
                  }}
                />
              </div>
              <label className="flex cursor-pointer items-center gap-3 rounded-[6px] border border-[color:var(--border)] px-4 py-3">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[color:var(--accent)]"
                  checked={dailyMasturbated}
                  onChange={(e) => setDailyMasturbated(e.target.checked)}
                />
                <span className="text-[13px]">记录今日私密状态</span>
              </label>
              <div className="hint">
                当前状态：{formatPrivateHabitLabel(dailyMasturbated)}
              </div>
              <button
                className="button buttonPrimary"
                onClick={saveDaily}
                disabled={isSavingDaily}
              >
                {isSavingDaily ? "保存中..." : "保存私密记录"}
              </button>
            </div>

            <div className="card flex flex-col gap-4 p-6">
              <div className="flex items-center justify-between">
                <div className="text-[13px] font-semibold tracking-tight">最近私密状态</div>
                <div className="mono">近 31 天</div>
              </div>
              <div className="flex flex-col">
                {dailyHistory.length > 0 ? (
                  dailyHistory.slice(0, 31).map((h) => (
                    <div
                      key={h.id}
                      className="flex items-center justify-between gap-4 border-t border-[color:var(--border)] py-3 first:border-t-0 first:pt-0"
                    >
                      <div>
                        <div className="mono">{h.date}</div>
                        <div className="text-[11.5px] text-[color:var(--muted)]">
                          私密状态：{formatPrivateHabitLabel(h.masturbated)}
                        </div>
                      </div>
                      <button className="button" onClick={() => setDailyDate(h.date)}>
                        查看
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="empty">暂无私密记录</div>
                )}
              </div>
            </div>
          </div>
        )}

        {tab === "bodyshape" && <BodyShapeTab />}
        {tab === "photos" && <PhotosTab />}
        {tab === "site" && <SiteContentTab active={tab === "site"} />}
        
        {tab === "documents" && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_2fr]">
            {/* 上传表单 */}
            <div className="card flex h-fit flex-col gap-5 p-6">
              <div className="text-[13px] font-semibold tracking-tight">上传新文档</div>
              
              <div className="field">
                <label className="label">文档类型</label>
                <select
                  className="select"
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                >
                  <option value="resume">简历 (Resume)</option>
                  <option value="certificate">证书 (Certificate)</option>
                  <option value="other">其他 (Other)</option>
                </select>
              </div>

              <div className="field">
                <label className="label">文档标题</label>
                <input
                  className="input"
                  placeholder="如：软件设计师证书、2024年前端简历..."
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                />
              </div>

              <div className="field">
                <label className="label">选择文件 (PDF/图片等)</label>
                <input
                  type="file"
                  className="input"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    setDocFile(file);
                  }}
                />
              </div>

              <button
                className="button buttonPrimary mt-1"
                onClick={saveDocument}
                disabled={isUploadingDoc}
              >
                {isUploadingDoc ? "上传中..." : "上传并保存"}
              </button>
            </div>

            {/* 文档列表 */}
            <div className="card flex flex-col gap-5 p-6">
              <div className="flex items-center justify-between">
                <div className="text-[13px] font-semibold tracking-tight">已上传的文档</div>
                <div className="mono">共 {documents.length} 个</div>
              </div>
              
              <div className="flex flex-col">
                {documents.length > 0 ? (
                  documents.map((doc) => (
                    <div key={doc.id} className="flex flex-col justify-between gap-3 border-t border-[color:var(--border)] py-4 first:border-t-0 first:pt-0 md:flex-row md:items-center">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <span className="badge">
                            {doc.type === 'resume' ? '简历' : doc.type === 'certificate' ? '证书' : '其他'}
                          </span>
                          <span className="text-[13px] font-medium">{doc.title}</span>
                        </div>
                        <div className="font-mono text-[10.5px] text-[color:var(--muted)]">
                          上传于 {new Date(doc.createdAt).toLocaleString()}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <a 
                          href={doc.fileUrl} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="button"
                        >
                          查看/下载
                        </a>
                        <button 
                          className="button buttonDanger"
                          onClick={() => deleteDocument(doc.id)}
                        >
                          删除
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="empty">暂无文档，请在左侧上传</div>
                )}
              </div>
            </div>
          </div>
        )}

        {tab === "chat" && (
          <div className="card flex h-[calc(100vh-3rem)] flex-col gap-4 p-6">
            <div className="text-[13px] font-semibold tracking-tight">AI 助手 (DeepSeek)</div>
            
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto rounded-[6px] border border-[color:var(--border)] p-4">
              {chatMessages.length === 0 ? (
                <div className="my-auto text-center text-[12.5px] text-[color:var(--muted)]">
                  有什么我可以帮你的？
                </div>
              ) : (
                chatMessages.map((msg, idx) => (
                  <div key={idx} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[80%] rounded-[6px] px-4 py-2.5 text-[13.5px] leading-6 ${
                      msg.role === "user" 
                        ? "bg-[color:var(--text)] text-[color:var(--bg)]" 
                        : "border border-[color:var(--border)] bg-[color:var(--surface)]"
                    }`}>
                      <pre className="whitespace-pre-wrap font-sans">{msg.content}</pre>
                    </div>
                  </div>
                ))
              )}
              {isChatLoading && (
                <div className="flex justify-start">
                  <div className="max-w-[80%] rounded-[6px] border border-[color:var(--border)] bg-[color:var(--surface)] px-4 py-2.5 text-[13.5px]">
                    <span className="animate-pulse">思考中...</span>
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <input
                className="input flex-1"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="输入你的问题..."
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendChatMessage();
                  }
                }}
                disabled={isChatLoading}
              />
              <button 
                className="button buttonPrimary" 
                onClick={sendChatMessage}
                disabled={isChatLoading || !chatInput.trim()}
              >
                发送
              </button>
            </div>
          </div>
        )}
        </div>
      </main>
    </div>
  );
}
