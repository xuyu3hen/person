"use client";

import { Menu, X, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { useActiveSection } from "@/hooks/useActiveSection";
import type { SiteContent } from "@/lib/site-content";
import type { SectionId } from "@/lib/sections";
import { scrollToSection } from "@/lib/sections";

import { ThemeToggle } from "./ThemeToggle";

import pkg from "../../package.json";

export function TopNav({ siteContent }: { siteContent: SiteContent }) {
  const ids = useMemo(
    () =>
      siteContent.nav.map((x) => x.id).filter((id): id is SectionId => Boolean(id)),
    [siteContent.nav]
  );
  const activeId = useActiveSection(ids);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const isHome = pathname === "/";

  function onPick(id: SectionId) {
    if (isHome) {
      scrollToSection(id);
    } else {
      router.push(`/#${id}`);
    }
    setOpen(false);
  }

  return (
    <header className="sticky top-0 z-50 border-b border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--bg)_92%,transparent)] backdrop-blur-sm">
      <div className="container flex h-14 items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onPick("home")}
            className="text-[13px] font-semibold tracking-tight transition-colors hover:text-[color:var(--accent)]"
          >
            {siteContent.profile.name}
          </button>
          <span className="hidden text-[color:var(--faint)] sm:inline">/</span>
          <span className="hidden text-[11px] uppercase tracking-[0.14em] text-[color:var(--muted)] sm:inline">
            {siteContent.profile.tagline || "Build · Research · Journal"}
          </span>
          <span className="mono hidden lg:inline">v{pkg.version}</span>
        </div>

        <nav className="hidden items-center gap-1 md:flex">
          {siteContent.nav.map((item) => {
            const isActive = isHome && item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onPick(item.id as SectionId)}
                className={
                  "relative px-3 py-1.5 text-[13px] transition-colors " +
                  (isActive
                    ? "text-[color:var(--text)] after:absolute after:inset-x-3 after:-bottom-[9px] after:h-px after:bg-[color:var(--accent)]"
                    : "text-[color:var(--muted)] hover:text-[color:var(--text)]")
                }
              >
                {item.label}
              </button>
            );
          })}
          <span className="mx-2 h-4 w-px bg-[color:var(--border)]" />
          <Link
            href="/timeline/"
            className="px-3 py-1.5 text-[13px] text-[color:var(--muted)] transition-colors hover:text-[color:var(--text)]"
          >
            时间流
          </Link>
          <Link
            href="/posts"
            className="px-3 py-1.5 text-[13px] text-[color:var(--muted)] transition-colors hover:text-[color:var(--text)]"
          >
            文章
          </Link>
          <Link
            href="/photos"
            className="px-3 py-1.5 text-[13px] text-[color:var(--muted)] transition-colors hover:text-[color:var(--text)]"
          >
            相册
          </Link>
          <Link
            href="/admin"
            target="_blank"
            className="ml-2 inline-flex items-center gap-1.5 px-2 py-1.5 text-[13px] text-[color:var(--muted)] transition-colors hover:text-[color:var(--text)]"
            title="进入后台"
          >
            <Settings size={14} />
            后台
          </Link>
          <div className="ml-2">
            <ThemeToggle />
          </div>
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            className="button h-8 w-8 px-0"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "关闭菜单" : "打开菜单"}
          >
            {open ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-[color:var(--border)] bg-[color:var(--bg)] md:hidden">
          <div className="container flex flex-col py-3">
            {siteContent.nav.map((item) => {
              const isActive = isHome && item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onPick(item.id as SectionId)}
                  className={
                    "flex items-center justify-between border-b border-[color:var(--border)] py-3 text-left text-[13px] last:border-b-0 " +
                    (isActive
                      ? "text-[color:var(--text)]"
                      : "text-[color:var(--muted)]")
                  }
                >
                  <span>{item.label}</span>
                  <span className="mono">#{item.id}</span>
                </button>
              );
            })}
            <Link
              href="/timeline/"
              className="flex items-center justify-between border-b border-[color:var(--border)] py-3 text-[13px] text-[color:var(--muted)]"
              onClick={() => setOpen(false)}
            >
              <span>时间流</span>
              <span className="mono">日记 + 笔记</span>
            </Link>
            <Link
              href="/posts"
              className="flex items-center justify-between border-b border-[color:var(--border)] py-3 text-[13px] text-[color:var(--muted)]"
              onClick={() => setOpen(false)}
            >
              <span>文章</span>
              <span className="mono">公开笔记</span>
            </Link>
            <Link
              href="/photos"
              className="flex items-center justify-between border-b border-[color:var(--border)] py-3 text-[13px] text-[color:var(--muted)]"
              onClick={() => setOpen(false)}
            >
              <span>相册</span>
              <span className="mono">照片集</span>
            </Link>
            <Link
              href="/admin"
              className="flex items-center justify-between py-3 text-[13px] text-[color:var(--muted)]"
              onClick={() => setOpen(false)}
            >
              <span className="inline-flex items-center gap-2">
                <Settings size={14} />
                后台
              </span>
              <span className="mono">控制台</span>
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
