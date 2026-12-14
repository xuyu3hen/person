import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

import { DiaryEditor } from "@/components/admin/DiaryEditor";
import { getAdminCookieName, verifyAdminSessionCookieValue } from "@/lib/admin-auth";
import { ensureSchema, getSql } from "@/lib/db";
import type { DiaryEntry } from "@/lib/diary";

export const runtime = "nodejs";

export default async function EditDiaryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const cookie = (await cookies()).get(getAdminCookieName())?.value;
  if (!verifyAdminSessionCookieValue(cookie)) {
    redirect("/admin");
  }

  await ensureSchema();
  const sql = getSql();
  const result = await sql`
    SELECT id, date, title, content, mood, weather, tags, photos, created_at, updated_at
    FROM journal_diary
    WHERE id = ${id};
  `;

  if (!result.rows.length) {
    return (
      <div className="appShell min-h-screen bg-[color:var(--bg)]">
        <div className="container py-16">
          <div className="card p-6">
            <div className="text-base font-semibold tracking-tight">未找到日记</div>
            <div className="mt-2 text-sm text-[color:var(--muted)]">
              这篇日记可能已被删除。
            </div>
            <Link href="/admin/diary/" className="button mt-5 text-xs">
              返回日记列表
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const r = result.rows[0] as Record<string, unknown>;
  const entry: DiaryEntry = {
    id: String(r.id),
    date: String(r.date).slice(0, 10),
    title: String(r.title),
    content: String(r.content),
    mood: r.mood ? String(r.mood) : "",
    weather: r.weather ? String(r.weather) : "",
    tags: Array.isArray(r.tags) ? (r.tags as string[]) : [],
    photos: Array.isArray(r.photos) ? (r.photos as string[]) : [],
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };

  return <DiaryEditor mode="edit" entry={entry} />;
}
