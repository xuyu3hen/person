import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { DiaryList } from "@/components/admin/DiaryList";
import { getAdminCookieName, verifyAdminSessionCookieValue } from "@/lib/admin-auth";

export const runtime = "nodejs";

export default async function AdminDiaryPage() {
  const cookie = (await cookies()).get(getAdminCookieName())?.value;
  if (!verifyAdminSessionCookieValue(cookie)) {
    redirect("/admin");
  }

  return (
    <div className="appShell min-h-screen bg-[color:var(--bg)]">
      <header className="sticky top-0 z-30 border-b border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--bg)_82%,transparent)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-3">
          <Link href="/admin/" className="button text-xs">
            <ArrowLeft size={14} />
            控制台
          </Link>
          <div className="text-sm font-semibold tracking-tight">日记工作台</div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-7">
        <DiaryList />
      </main>
    </div>
  );
}
