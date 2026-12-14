"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  format,
  parseISO,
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
import { PhotosTab } from "@/components/admin/PhotosTab";
import { SiteContentTab } from "@/components/admin/SiteContentTab";
import type { DiaryEntry } from "@/lib/diary";

import {
  ArrowLeft,
  Bot,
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
  ScrollText,
  Sparkles,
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
  const [tab, setTab] = useState<AdminTab>("notes");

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

  const filteredNotes = useMemo(() => {
    if (!noteSearch.trim()) return notes;
    const lower = noteSearch.toLowerCase();
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(lower) ||
        n.content.toLowerCase().includes(lower) ||
        n.tags.some((t) => t.toLowerCase().includes(lower))
    );
  }, [notes, noteSearch]);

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
      api<DiaryEntry[]>("/api/admin/diary/?limit=20")
        .then(setDiaryEntries)
        .catch(() => setDiaryEntries([]));
      setStatus("已同步");
    } catch (e: unknown) {
      setStatus(`同步失败：${errorMessage(e)}`);
    }
  }

  const notesByDate = useMemo(() => {
    const map: Record<string, Note[]> = {};
    notes.forEach((n) => {
      const d = format(parseISO(n.createdAt), "yyyy-MM-dd");
      if (!map[d]) map[d] = [];
      map[d].push(n);
    });
    return map;
  }, [notes]);

  const recentEntries = useMemo(() => {
    const items: {
      id: string;
      kind: string;
      title: string;
      meta: string;
      timestamp: string;
      tab?: AdminTab;
      href?: string;
    }[] = [
      ...notes.map((n) => ({
        id: `note-${n.id}`,
        kind: "笔记",
        title: n.title,
        meta: n.tags.length ? n.tags.join(" · ") : n.visibility,
        timestamp: n.createdAt,
        tab: "notes" as const,
      })),
      ...diaryEntries.map((entry) => ({
        id: `diary-${entry.id}`,
        kind: "日记",
        title: entry.title,
        meta: entry.date,
        timestamp: entry.createdAt,
        href: "/admin/diary/",
      })),
      ...dailyHistory.map((item) => ({
        id: `daily-${item.id}`,
        kind: "体重记录",
        title: item.weight !== null ? `${item.weight} kg` : "未记录体重",
        meta: item.date,
        timestamp: item.createdAt,
        tab: "daily" as const,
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
      .slice(0, 20);
  }, [notes, diaryEntries, dailyHistory, documents]);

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
        <div className="card p-6">加载中…</div>
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="appShell container py-20">
        <div className="mx-auto max-w-2xl">
          <div className="flex items-center justify-between gap-3"><div className="sectionEyebrow">Private Console</div><Link href="/" className="inline-flex items-center gap-1 text-xs text-[color:var(--accent)]"><ArrowLeft size={13} />返回前台</Link></div>
          <div className="card mt-4 p-8">
          <div className="text-2xl font-semibold tracking-tight">日记后台</div>
          <div className="mt-3 max-w-xl text-sm leading-7 text-[color:var(--muted)]">
            请输入后台密码（环境变量 `ADMIN_PASSWORD`）。
          </div>
          <div className="mt-6 flex gap-3">
            <input
              className="panelInset flex-1 rounded-full px-4 py-3"
              type="password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="后台密码"
              onKeyDown={(e) => {
                if (e.key === "Enter") onLogin();
              }}
            />
            <button className="button buttonPrimary" onClick={onLogin}>
              登录
            </button>
          </div>
          {status ? (
            <div className="mt-4 text-sm text-[color:var(--muted)]">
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
      href?: string;
    }[];
  }[] = [
    {
      title: "Brand",
      items: [{ id: "site", label: "站点内容", icon: Layers3 }],
    },
    {
      title: "Capture",
      items: [
        { id: "notes", label: "笔记", icon: NotebookPen },
        { id: "diary", label: "日记", icon: ScrollText, href: "/admin/diary/" },
      ],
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
    <div className="appShell flex min-h-screen bg-[color:var(--bg)]">
      {/* Left Sidebar */}
      <aside className="fixed left-3 top-3 bottom-3 z-20 flex w-[248px] flex-col gap-4 overflow-y-auto rounded-[28px] border border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--panel-strong)_94%,transparent)] p-5 shadow-[0_28px_80px_rgba(2,6,23,0.34)] backdrop-blur-xl">
        <div className="flex items-center justify-between mb-2">
          <div>
            <div className="text-[11px] uppercase tracking-[0.22em] text-[color:var(--muted)]">Workspace</div>
            <div className="mt-1 flex items-center gap-2 text-base font-semibold tracking-tight">
              <LayoutDashboard size={16} className="text-[color:var(--accent)]" />
              <span>控制台</span>
            </div>
          </div>
          <div className="rounded-full border border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--surface)_100%,transparent)] px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] text-[color:var(--muted)]">
            Solo OS
          </div>
        </div>
        <div className="flex flex-col gap-4">
          {navGroups.map((group) => (
            <div key={group.title} className="flex flex-col gap-2">
              <div className="px-2 text-[11px] uppercase tracking-[0.18em] text-[color:var(--muted)]">
                {group.title}
              </div>
              <div className="flex flex-col gap-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = !item.href && tab === item.id;
                  const className = `flex items-center justify-between rounded-2xl px-4 py-3 text-left transition-all ${
                    active
                      ? "bg-[linear-gradient(135deg,color-mix(in_srgb,var(--accent)_28%,transparent),color-mix(in_srgb,var(--accent-strong)_16%,transparent))] text-[color:var(--text)] shadow-[0_14px_34px_color-mix(in_srgb,var(--accent)_12%,transparent)]"
                      : "hover:bg-[color:color-mix(in_srgb,var(--surface)_100%,transparent)] text-[color:var(--muted)]"
                  }`;
                  const inner = (
                    <>
                      <div className="flex items-center gap-3">
                        <Icon size={16} className={active ? "text-[color:var(--accent)]" : ""} />
                        <span className="text-sm">{item.label}</span>
                      </div>
                      {active ? <Sparkles size={14} className="text-[color:var(--accent)]" /> : null}
                    </>
                  );

                  if (item.href) {
                    return (
                      <Link key={item.id} href={item.href} className={className}>
                        {inner}
                      </Link>
                    );
                  }

                  return (
                    <button
                      key={item.id}
                      className={className}
                      onClick={() => setTab(item.id as AdminTab)}
                    >
                      {inner}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="panelInset mt-auto rounded-[22px] p-4 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[color:var(--muted)]">
            <FileStack size={13} />
            System Status
          </div>
          <div className="text-sm text-[color:var(--muted)] min-h-[40px]">
            {status}
          </div>
          <button className="button w-full" onClick={refreshAll}>
            <RefreshCw size={14} />
            同步数据
          </button>
          <Link
            href="/"
            className="button w-full flex items-center justify-center gap-2"
          >
            <ArrowLeft size={14} />
            返回前台
          </Link>
          <button className="button w-full" onClick={onLogout}>
            退出登录
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-[268px] max-w-[1320px] p-7">
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="sectionEyebrow">Private Command Deck</div>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight">Solo Builder Console</h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-[color:var(--muted)]">
              在一个界面里管理你的记录、计划、知识资产和日常节奏，把生活系统像产品一样持续迭代。
            </p>
          </div>
          <div className="panelInset flex items-center gap-3 rounded-[22px] px-4 py-4 text-sm text-[color:var(--muted)]">
            <Sparkles size={16} className="text-[color:var(--accent)]" />
            <span>当前模块：{navGroups.flatMap((group) => group.items).find((item) => item.id === tab)?.label ?? "控制台"}</span>
          </div>
        </div>

        <div className="mb-8 card p-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="text-base font-semibold tracking-tight">最近内容</div>
              <div className="mt-1 text-xs text-[color:var(--muted)]">
                按时间倒序展示你填写的笔记、日记、体重记录与文档。
              </div>
            </div>
            <div className="text-xs text-[color:var(--muted)]">
              共 {recentEntries.length} 条
            </div>
          </div>

          <div className="mt-4 flex flex-col">
            {recentEntries.length ? (
              recentEntries.map((item) => {
                const content = (
                  <>
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="shrink-0 rounded-full border border-[color:var(--border)] px-2.5 py-0.5 text-[11px] text-[color:var(--muted)]">
                        {item.kind}
                      </span>
                      <span className="truncate text-sm font-medium">
                        {item.title || "未命名"}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 pl-[3.6rem] text-xs text-[color:var(--muted)]">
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
                  </>
                );

                const rowClass =
                  "flex flex-col gap-1 border-t border-[color:var(--border)] py-3 text-left first:border-t-0 first:pt-0 hover:text-[color:var(--accent)]";

                return item.href ? (
                  <Link key={item.id} href={item.href} className={rowClass}>
                    {content}
                  </Link>
                ) : (
                  <button
                    key={item.id}
                    type="button"
                    className={rowClass}
                    onClick={() => item.tab && setTab(item.tab)}
                  >
                    {content}
                  </button>
                );
              })
            ) : (
              <div className="text-sm text-[color:var(--muted)]">
                还没有填写内容。
              </div>
            )}
          </div>
        </div>

        {tab === "notes" && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.5fr]">
            <div className="card p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="text-base font-semibold tracking-tight">笔记列表</div>
                <div className="flex items-center gap-2">
                  <button
                    className={`text-xs px-2 py-1 rounded ${noteView === "list" ? "bg-[color:var(--accent)] text-white" : "bg-[color:var(--panel)]"}`}
                    onClick={() => setNoteView("list")}
                  >
                    列表
                  </button>
                  <button
                    className={`text-xs px-2 py-1 rounded ${noteView === "calendar" ? "bg-[color:var(--accent)] text-white" : "bg-[color:var(--panel)]"}`}
                    onClick={() => setNoteView("calendar")}
                  >
                    日历
                  </button>
                </div>
              </div>
              
              {noteView === "list" ? (
                <>
                  <input
                    className="rounded-full border border-[color:var(--border)] bg-[color:var(--panel)] px-4 py-2 text-sm"
                    placeholder="搜索笔记 (标题/内容/标签)..."
                    value={noteSearch}
                    onChange={(e) => setNoteSearch(e.target.value)}
                  />
                  <div className="flex flex-col gap-2 max-h-[70vh] overflow-y-auto pr-2 no-scrollbar">
                    {filteredNotes.length ? (
                      filteredNotes.map((n) => (
                        <div
                          key={n.id}
                          className={`card p-4 cursor-pointer border ${viewingId === n.id || editingId === n.id ? "border-[color:var(--accent)]" : "border-transparent"}`}
                          role="button"
                          tabIndex={0}
                          onClick={() => {
                            setEditingId("");
                            setViewingId(n.id);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setEditingId("");
                              setViewingId(n.id);
                            }
                          }}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="text-sm font-semibold tracking-tight">
                                {n.title}
                              </div>
                              <div className="mt-1 text-xs text-[color:var(--muted)]">
                                {n.visibility} · {new Date(n.createdAt).toLocaleString()}
                              </div>
                              {n.tags.length ? (
                                <div className="mt-2 flex flex-wrap gap-2">
                                  {n.tags.map((t) => (
                                    <span
                                      key={t}
                                      className="rounded-full border border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--panel)_70%,transparent)] px-3 py-1 text-xs font-mono text-[color:var(--muted)]"
                                    >
                                      {t}
                                    </span>
                                  ))}
                                </div>
                              ) : null}
                            </div>
                            <div className="flex flex-col gap-2 whitespace-nowrap">
                              <button
                                className="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingId(n.id);
                                  setViewingId("");
                                }}
                              >
                                编辑
                              </button>
                              <button
                                className="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteNote(n.id);
                                }}
                              >
                                删除
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-sm text-[color:var(--muted)]">暂无笔记</div>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex flex-col flex-1 h-[75vh] min-h-[700px] overflow-hidden mt-4">
                  <div className="flex items-center justify-between mb-6">
                    <button
                      className="button px-3 py-1"
                      onClick={() => setCalendarMonth((m) => subMonths(m, 1))}
                    >
                      &lt; 上一月
                    </button>
                    <div className="text-lg font-bold tracking-tight text-center">
                      {format(calendarMonth, "yyyy年 MM月")}
                    </div>
                    <button
                      className="button px-3 py-1"
                      onClick={() => setCalendarMonth((m) => addMonths(m, 1))}
                    >
                      下一月 &gt;
                    </button>
                  </div>
      
                  <div className="grid grid-cols-7 gap-3 text-center text-sm font-semibold text-[color:var(--muted)] mb-3">
                    {["周日", "周一", "周二", "周三", "周四", "周五", "周六"].map((d) => (
                      <div key={d} className="py-2 bg-[color:color-mix(in_srgb,var(--panel)_30%,transparent)] rounded-lg">{d}</div>
                    ))}
                  </div>
      
                  <div className="grid grid-cols-7 gap-3 flex-1 auto-rows-fr overflow-y-auto no-scrollbar pb-4">
                    {calendarDays.map((day) => {
                      const dStr = format(day, "yyyy-MM-dd");
                      const dayNotes = notesByDate[dStr] || [];
                      const isCurMonth = isSameMonth(day, calendarMonth);
                      const isTodayDay = isToday(day);
      
                      return (
                        <div
                          key={dStr}
                          className={`border rounded-2xl p-3 flex flex-col overflow-hidden cursor-pointer transition-all min-h-[120px] ${
                            isCurMonth
                              ? "border-[color:var(--border)] bg-[color:var(--panel)] hover:bg-[color:color-mix(in_srgb,var(--panel)_80%,transparent)] hover:shadow-md hover:-translate-y-0.5"
                              : "border-transparent opacity-40 bg-[color:color-mix(in_srgb,var(--panel)_30%,transparent)]"
                          } ${isTodayDay ? "ring-2 ring-[color:var(--accent)] bg-[color:color-mix(in_srgb,var(--accent)_5%,var(--panel))]" : ""}`}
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
                          }}
                        >
                          <div
                            className={`text-right text-base mb-2 ${
                              isTodayDay ? "text-[color:var(--accent)] font-bold" : "text-[color:var(--muted)] font-medium"
                            }`}
                          >
                            {format(day, "d")}
                          </div>
                          <div className="flex flex-col gap-2 overflow-y-auto no-scrollbar">
                            {dayNotes.map((n) => (
                              <div
                                key={n.id}
                                className="text-sm font-medium truncate rounded-lg bg-[color:color-mix(in_srgb,var(--accent)_15%,transparent)] hover:bg-[color:color-mix(in_srgb,var(--accent)_30%,transparent)] px-3 py-1.5 text-[color:var(--accent)] transition-colors shadow-sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setViewingId(n.id);
                                  setEditingId("");
                                }}
                                title={n.title}
                              >
                                {n.title}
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

            {viewingNote ? (
              <div className="card p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-base font-semibold tracking-tight">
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
                <div className="mt-4 rounded-2xl border border-[color:var(--border)] bg-[color:var(--panel)] p-4 max-h-[70vh] overflow-y-auto">
                  <pre className="whitespace-pre-wrap break-words text-[15px] leading-[1.7]">
                    {viewingNote.content}
                  </pre>
                </div>
              </div>
            ) : (
              <div className="card p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-base font-semibold tracking-tight">
                    {editingId ? "编辑笔记" : noteVisibility === "public" ? "新建文章" : "新建笔记"}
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
                  <div className="mt-2 text-xs text-[color:var(--muted)]">
                    创建于 {new Date(editingNote.createdAt).toLocaleString()} · 更新于{" "}
                    {new Date(editingNote.updatedAt).toLocaleString()}
                  </div>
                ) : (
                  <div className="mt-2 text-xs text-[color:var(--muted)]">
                    选择私有或可展示（public）。
                  </div>
                )}

                <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto_auto]">
                  <input
                    className="rounded-full border border-[color:var(--border)] bg-[color:var(--panel)] px-4 py-3"
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                    placeholder="标题"
                    disabled={isSavingNote}
                  />
                  <input
                    type="datetime-local"
                    className="rounded-full border border-[color:var(--border)] bg-[color:var(--panel)] px-4 py-3 text-sm min-w-[200px]"
                    value={noteCreatedAt}
                    onChange={(e) => setNoteCreatedAt(e.target.value)}
                    disabled={isSavingNote}
                  />
                  <select
                    className="rounded-full border border-[color:var(--border)] bg-[color:var(--panel)] px-4 py-3"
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
                  className="md:col-span-3 rounded-full border border-[color:var(--border)] bg-[color:var(--panel)] px-4 py-3"
                  value={noteTags}
                  onChange={(e) => setNoteTags(e.target.value)}
                  placeholder="标签（逗号分隔）"
                  disabled={isSavingNote}
                />
                </div>

                <div className="flex flex-col gap-3 mt-3">
                  <textarea
                    className="w-full min-h-[400px] rounded-2xl border border-[color:var(--border)] bg-[color:var(--panel)] px-4 py-3"
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    placeholder="内容（支持 Markdown 文本）…"
                  />
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button className="button buttonPrimary" onClick={saveNote} disabled={isSavingNote}>
                    {isSavingNote ? "保存中..." : "保存"}
                  </button>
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
                    清空
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "daily" && (
          <div className="card p-6 flex flex-col gap-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="text-lg font-semibold tracking-tight">每日记录</div>
              <input
                type="date"
                max={todayYmd()}
                className="rounded-xl border border-[color:var(--border)] bg-[color:var(--panel)] px-4 py-2 text-sm"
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
            
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium">体重 (kg)</label>
              <input
                className="rounded-xl border border-[color:var(--border)] bg-[color:var(--panel)] px-4 py-3"
                type="number"
                step="0.1"
                placeholder="例如：65.5"
                value={dailyWeight}
                onChange={(e) => setDailyWeight(e.target.value)}
              />
            </div>

            <div className="mt-4 flex gap-3">
              <button className="button buttonPrimary flex-1" onClick={saveDaily} disabled={isSavingDaily}>
                {isSavingDaily ? "保存中..." : `保存 ${dailyDate} 的记录`}
              </button>
            </div>

            <hr className="my-4 border-[color:var(--border)]" />
            <div className="text-md font-semibold tracking-tight">数据可视化</div>
            <div className="border border-[color:var(--border)] rounded-xl bg-[color:color-mix(in_srgb,var(--panel)_50%,transparent)] p-4">
              <DailyChart data={dailyHistory} />
            </div>

            <hr className="my-4 border-[color:var(--border)]" />
            <div className="flex items-center justify-between">
              <div className="text-md font-semibold tracking-tight">历史记录</div>
              <div className="flex items-center gap-2">
                <button 
                  className={`text-xs px-2 py-1 rounded transition-colors ${dailyViewMode === "list" ? "bg-[color:var(--accent)] text-white" : "bg-[color:var(--panel)] text-[color:var(--muted)]"}`}
                  onClick={() => setDailyViewMode("list")}
                >
                  列表
                </button>
                <button 
                  className={`text-xs px-2 py-1 rounded transition-colors ${dailyViewMode === "calendar" ? "bg-[color:var(--accent)] text-white" : "bg-[color:var(--panel)] text-[color:var(--muted)]"}`}
                  onClick={() => setDailyViewMode("calendar")}
                >
                  日历
                </button>
                <button 
                  className="text-xs px-2 py-1 rounded bg-[color:var(--panel)] text-[color:var(--muted)] hover:text-[color:var(--text)] transition-colors border border-[color:var(--border)] ml-2"
                  onClick={exportDailyMarkdown}
                  title="导出为 Markdown"
                >
                  ↓ 导出 MD
                </button>
              </div>
            </div>
            
            {dailyViewMode === "list" ? (
              <div className="flex flex-col gap-3">
                {dailyHistory.length > 0 ? (
                  dailyHistory.map((h) => (
                    <div key={h.id} className="flex items-center justify-between p-4 border border-[color:var(--border)] rounded-xl bg-[color:color-mix(in_srgb,var(--panel)_50%,transparent)]">
                      <div className="font-mono text-sm">{h.date}</div>
                      <div className="text-sm font-medium flex gap-4">
                        <span>{h.weight !== null ? `${h.weight} kg` : "体重未记录"}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-sm text-[color:var(--muted)]">暂无历史记录</div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-7 gap-2">
                {["日", "一", "二", "三", "四", "五", "六"].map(day => (
                  <div key={day} className="text-center text-xs font-medium text-[color:var(--muted)] pb-2">{day}</div>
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
                    className={`aspect-square rounded-lg border p-1 flex flex-col items-center justify-center cursor-pointer transition-colors text-xs
                      ${h.date === dailyDate ? 'border-[color:var(--accent)] bg-[color:color-mix(in_srgb,var(--accent)_10%,transparent)]' : 'border-[color:var(--border)] bg-[color:var(--panel)] hover:bg-[color:color-mix(in_srgb,var(--panel)_80%,transparent)]'}
                    `}
                  >
                    <span className="font-mono opacity-60 mb-1">{h.date.slice(8, 10)}</span>
                    <span>{h.weight !== null ? `${h.weight}` : "-"}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "private" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.95fr_1.05fr]">
            <div className="card p-6 flex flex-col gap-5">
              <div className="text-lg font-semibold tracking-tight">私密记录</div>
              <div className="text-sm leading-7 text-[color:var(--muted)]">
                这部分已从主界面拆出，用于记录更私密的个人状态，避免在“每日记录”里直接出现敏感提问。
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">日期</label>
                <input
                  type="date"
                  max={todayYmd()}
                  className="rounded-xl border border-[color:var(--border)] bg-[color:var(--panel)] px-4 py-3 text-sm"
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
              <label className="flex items-center gap-3 rounded-xl border border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--panel)_70%,transparent)] px-4 py-4 cursor-pointer">
                <input
                  type="checkbox"
                  className="w-5 h-5 rounded border-[color:var(--border)]"
                  checked={dailyMasturbated}
                  onChange={(e) => setDailyMasturbated(e.target.checked)}
                />
                <span className="text-sm font-medium">记录今日私密状态</span>
              </label>
              <div className="text-xs text-[color:var(--muted)]">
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

            <div className="card p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="text-lg font-semibold tracking-tight">最近私密状态</div>
                <div className="text-sm text-[color:var(--muted)]">近 31 天</div>
              </div>
              <div className="flex flex-col gap-3">
                {dailyHistory.length > 0 ? (
                  dailyHistory.slice(0, 31).map((h) => (
                    <div
                      key={h.id}
                      className="flex items-center justify-between gap-4 rounded-xl border border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--panel)_60%,transparent)] p-4"
                    >
                      <div>
                        <div className="font-mono text-sm">{h.date}</div>
                        <div className="text-xs text-[color:var(--muted)]">
                          私密状态：{formatPrivateHabitLabel(h.masturbated)}
                        </div>
                      </div>
                      <button className="button" onClick={() => setDailyDate(h.date)}>
                        查看
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="text-sm text-[color:var(--muted)]">暂无私密记录</div>
                )}
              </div>
            </div>
          </div>
        )}

        {tab === "bodyshape" && <BodyShapeTab />}
        {tab === "photos" && <PhotosTab />}
        {tab === "site" && <SiteContentTab active={tab === "site"} />}
        
        {tab === "documents" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_2fr]">
            {/* 上传表单 */}
            <div className="card p-6 flex flex-col gap-5 h-fit">
              <div className="text-lg font-semibold tracking-tight">上传新文档</div>
              
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-[color:var(--text)]">文档类型</label>
                <select
                  className="rounded-xl border border-[color:var(--border)] bg-[color:var(--panel)] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[color:var(--accent)]"
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                >
                  <option value="resume">简历 (Resume)</option>
                  <option value="certificate">证书 (Certificate)</option>
                  <option value="other">其他 (Other)</option>
                </select>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-[color:var(--text)]">文档标题</label>
                <input
                  className="rounded-xl border border-[color:var(--border)] bg-[color:var(--panel)] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[color:var(--accent)]"
                  placeholder="如：软件设计师证书、2024年前端简历..."
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-[color:var(--text)]">选择文件 (PDF/图片等)</label>
                <input
                  type="file"
                  className="rounded-xl border border-[color:var(--border)] bg-[color:var(--panel)] px-4 py-3 text-sm"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    setDocFile(file);
                  }}
                />
              </div>

              <button
                className="button buttonPrimary mt-2"
                onClick={saveDocument}
                disabled={isUploadingDoc}
              >
                {isUploadingDoc ? "上传中..." : "上传并保存"}
              </button>
            </div>

            {/* 文档列表 */}
            <div className="card p-6 flex flex-col gap-5">
              <div className="flex items-center justify-between">
                <div className="text-lg font-semibold tracking-tight">已上传的文档</div>
                <div className="text-sm text-[color:var(--muted)]">共 {documents.length} 个</div>
              </div>
              
              <div className="flex flex-col gap-4">
                {documents.length > 0 ? (
                  documents.map((doc) => (
                    <div key={doc.id} className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-xl border border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--panel)_50%,transparent)] hover:bg-[color:var(--panel)] transition-colors">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${
                            doc.type === 'resume' ? 'bg-blue-500/20 text-blue-600' :
                            doc.type === 'certificate' ? 'bg-green-500/20 text-green-600' :
                            'bg-gray-500/20 text-gray-600'
                          }`}>
                            {doc.type === 'resume' ? '简历' : doc.type === 'certificate' ? '证书' : '其他'}
                          </span>
                          <span className="font-medium">{doc.title}</span>
                        </div>
                        <div className="text-xs text-[color:var(--muted)]">
                          上传于 {new Date(doc.createdAt).toLocaleString()}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <a 
                          href={doc.fileUrl} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="button text-xs py-1.5"
                        >
                          查看/下载
                        </a>
                        <button 
                          className="button buttonDanger text-xs py-1.5"
                          onClick={() => deleteDocument(doc.id)}
                        >
                          删除
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-10 text-sm text-[color:var(--muted)]">
                    暂无文档，请在左侧上传
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {tab === "chat" && (
          <div className="card p-6 flex flex-col gap-5 h-[calc(100vh-3rem)]">
            <div className="text-lg font-semibold tracking-tight">AI 助手 (DeepSeek)</div>
            
            <div className="flex-1 overflow-y-auto rounded-2xl border border-[color:var(--border)] bg-[color:var(--panel)] p-4 flex flex-col gap-4">
              {chatMessages.length === 0 ? (
                <div className="text-sm text-[color:var(--muted)] text-center my-auto">
                  有什么我可以帮你的？
                </div>
              ) : (
                chatMessages.map((msg, idx) => (
                  <div key={idx} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed ${
                      msg.role === "user" 
                        ? "bg-[color:var(--accent)] text-white" 
                        : "bg-[color:color-mix(in_srgb,var(--panel)_50%,transparent)] border border-[color:var(--border)]"
                    }`}>
                      <pre className="whitespace-pre-wrap font-sans">{msg.content}</pre>
                    </div>
                  </div>
                ))
              )}
              {isChatLoading && (
                <div className="flex justify-start">
                  <div className="max-w-[80%] rounded-2xl px-4 py-3 text-[15px] bg-[color:color-mix(in_srgb,var(--panel)_50%,transparent)] border border-[color:var(--border)]">
                    <span className="animate-pulse">思考中...</span>
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <input
                className="flex-1 rounded-full border border-[color:var(--border)] bg-[color:var(--panel)] px-5 py-3 focus:outline-none focus:ring-2 focus:ring-[color:var(--accent)]"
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
                className="button buttonPrimary px-6" 
                onClick={sendChatMessage}
                disabled={isChatLoading || !chatInput.trim()}
              >
                发送
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
