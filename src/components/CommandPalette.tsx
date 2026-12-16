"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  FileText,
  Home,
  User,
  FolderGit2,
  Images,
  Briefcase,
  Settings,
  ArrowRight,
  Command,
} from "lucide-react";

interface Command {
  id: string;
  label: string;
  description?: string;
  icon: React.ReactNode;
  action: () => void;
  keywords?: string[];
}

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const commands: Command[] = [
    {
      id: "home",
      label: "回到首页",
      description: "跳转到首页",
      icon: <Home size={16} />,
      action: () => scrollToSection("home", router),
      keywords: ["home", "index", "首页", "主页"],
    },
    {
      id: "about",
      label: "关于我",
      description: "了解我的背景和经历",
      icon: <User size={16} />,
      action: () => scrollToSection("about", router),
      keywords: ["about", "关于", "介绍", "背景"],
    },
    {
      id: "projects",
      label: "开源项目",
      description: "浏览我的项目作品",
      icon: <FolderGit2 size={16} />,
      action: () => scrollToSection("projects", router),
      keywords: ["projects", "项目", "开源", "作品"],
    },
    {
      id: "experience",
      label: "工作经历",
      description: "查看我的职业经历",
      icon: <Briefcase size={16} />,
      action: () => scrollToSection("experience", router),
      keywords: ["experience", "工作", "经历", "职业"],
    },
    {
      id: "diary",
      label: "日记",
      description: "查看我的日记和日常记录",
      icon: <FileText size={16} />,
      action: () => scrollToSection("diary", router),
      keywords: ["diary", "日记", "日常", "记录"],
    },
    {
      id: "posts",
      label: "文章列表",
      description: "浏览所有文章",
      icon: <FileText size={16} />,
      action: () => {
        router.push("/posts");
      },
      keywords: ["posts", "文章", "blog", "博客"],
    },
    {
      id: "photos",
      label: "相册",
      description: "按相册浏览照片集",
      icon: <Images size={16} />,
      action: () => {
        router.push("/photos");
      },
      keywords: ["photos", "album", "相册", "照片", "图片", "gallery"],
    },
    {
      id: "admin",
      label: "后台管理",
      description: "进入管理后台",
      icon: <Settings size={16} />,
      action: () => {
        router.push("/admin");
      },
      keywords: ["admin", "管理", "后台", "设置"],
    },
  ];

  const filteredCommands = query.trim()
    ? commands.filter((cmd) => {
        const q = query.toLowerCase();
        return (
          cmd.label.toLowerCase().includes(q) ||
          cmd.description?.toLowerCase().includes(q) ||
          cmd.keywords?.some((k) => k.includes(q))
        );
      })
    : commands;

  const reset = useCallback(() => {
    setOpen(false);
    setQuery("");
    setActiveIndex(0);
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
      if (e.key === "Escape" && open) {
        reset();
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [open, reset]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  const handleQueryChange = useCallback((value: string) => {
    setQuery(value);
    setActiveIndex(0);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, filteredCommands.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const cmd = filteredCommands[activeIndex];
      if (cmd) {
        cmd.action();
        reset();
      }
    } else if (e.key === "Escape") {
      reset();
    }
  };

  // Scroll active item into view
  useEffect(() => {
    if (listRef.current) {
      const items = listRef.current.querySelectorAll('[data-cmd-item]');
      const active = items[activeIndex] as HTMLElement | undefined;
      active?.scrollIntoView({ block: "nearest" });
    }
  }, [activeIndex]);

  return (
    <>
      {/* Trigger hint */}
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-40 flex h-9 w-9 items-center justify-center rounded-[6px] border border-[color:var(--border-strong)] bg-[color:var(--panel)] text-[color:var(--muted)] transition-colors hover:text-[color:var(--text)]"
        title="命令面板 (Cmd+K)"
      >
        <Command size={15} />
      </button>

      {/* Overlay + Panel */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="fixed inset-0 z-50 bg-black/45"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={reset}
            />
            <motion.div
              className="fixed top-[15%] left-1/2 -translate-x-1/2 z-50 w-full max-w-lg"
              initial={{ opacity: 0, scale: 0.95, y: -12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -12 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
            >
              <div className="overflow-hidden rounded-[8px] border border-[color:var(--border-strong)] bg-[color:var(--panel-strong)]">
                {/* Search */}
                <div className="flex items-center gap-3 border-b border-[color:var(--border)] px-4 py-3">
                  <Search size={15} className="flex-shrink-0 text-[color:var(--muted)]" />
                  <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(e) => handleQueryChange(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="输入命令搜索..."
                    className="flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-[color:var(--faint)]"
                  />
                  <kbd className="kbd">ESC</kbd>
                </div>

                {/* Results */}
                <div ref={listRef} className="max-h-[320px] overflow-y-auto py-1">
                  {filteredCommands.length === 0 ? (
                    <div className="px-4 py-8 text-center text-[13px] text-[color:var(--muted)]">
                      没有找到匹配的命令
                    </div>
                  ) : (
                    filteredCommands.map((cmd, i) => (
                      <div
                        key={cmd.id}
                        data-cmd-item
                        onClick={() => {
                          cmd.action();
                          reset();
                        }}
                        className={`flex cursor-pointer items-center gap-3 px-4 py-2.5 transition-colors ${
                          i === activeIndex
                            ? "bg-[color:var(--surface)] text-[color:var(--text)]"
                            : "text-[color:var(--muted)] hover:bg-[color:var(--surface)] hover:text-[color:var(--text)]"
                        }`}
                        onMouseEnter={() => setActiveIndex(i)}
                      >
                        <span
                          className={
                            i === activeIndex
                              ? "text-[color:var(--text)]"
                              : "text-[color:var(--muted)]"
                          }
                        >
                          {cmd.icon}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="text-[13.5px] font-medium">{cmd.label}</div>
                          {cmd.description && (
                            <div className="truncate text-[11.5px] text-[color:var(--muted)]">
                              {cmd.description}
                            </div>
                          )}
                        </div>
                        {i === activeIndex && (
                          <ArrowRight size={13} className="flex-shrink-0 text-[color:var(--faint)]" />
                        )}
                      </div>
                    ))
                  )}
                </div>

                {/* Footer */}
                <div className="flex items-center gap-4 border-t border-[color:var(--border)] px-4 py-2 text-[10.5px] text-[color:var(--faint)]">
                  <span className="flex items-center gap-1">
                    <kbd className="kbd">↑↓</kbd>
                    导航
                  </span>
                  <span className="flex items-center gap-1">
                    <kbd className="kbd">↵</kbd>
                    选择
                  </span>
                  <span className="flex items-center gap-1">
                    <kbd className="kbd">Esc</kbd>
                    关闭
                  </span>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

function scrollToSection(id: string, router?: ReturnType<typeof useRouter>) {
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  } else {
    // Fallback: try navigating to the section on the homepage
    router?.push(`/#${id}`);
  }
}
