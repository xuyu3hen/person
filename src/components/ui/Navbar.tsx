"use client";

import React from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { ThemeSwitcher } from "./ThemeSwitcher";

export function Navbar({ children }: { children?: React.ReactNode }) {
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--bg)_92%,transparent)] backdrop-blur-sm">
      <div className={cn("container flex h-14 items-center justify-between")}>
        <div className="flex items-center gap-6">
          <div className="text-[13px] font-semibold tracking-tight">
            Design System
          </div>
          <nav className="hidden items-center gap-4 text-[12.5px] text-[color:var(--muted)] md:flex">
            <Link href="/" className="transition-colors hover:text-[color:var(--text)]">
              首页
            </Link>
            <Link href="/posts" className="transition-colors hover:text-[color:var(--text)]">
              文章
            </Link>
            <Link href="/photos" className="transition-colors hover:text-[color:var(--text)]">
              相册
            </Link>
            <Link href="/timeline/" className="transition-colors hover:text-[color:var(--text)]">
              时间流
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-3">
          {children}
          <ThemeSwitcher />
        </div>
      </div>
    </header>
  );
}
