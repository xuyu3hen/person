import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getAdminCookieName, verifyAdminSessionCookieValue } from "@/lib/admin-auth";
import { ensureSchema, getSql } from "@/lib/db";

export const runtime = "nodejs";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminNoteDetailPage({ params }: PageProps) {
  const { id } = await params;
  const cookie = (await cookies()).get(getAdminCookieName())?.value;
  if (!verifyAdminSessionCookieValue(cookie)) {
    redirect("/admin");
  }

  await ensureSchema();
  const sql = getSql();
  const result = await sql`
    SELECT id, title, content, visibility, tags, created_at, updated_at
    FROM journal_notes
    WHERE id = ${id};
  `;

  if (!result.rows.length) {
    return (
      <div className="container py-10">
        <div className="card p-6">
          <div className="text-base font-semibold tracking-tight">未找到</div>
          <div className="mt-2 text-sm text-[color:var(--muted)]">
            这条笔记可能已被删除。
          </div>
        </div>
      </div>
    );
  }

  const r = result.rows[0] as Record<string, unknown>;
  const title = String(r.title);
  const content = String(r.content);
  const visibility = r.visibility === "public" ? "public" : "private";
  const tags = Array.isArray(r.tags) ? (r.tags as string[]) : [];
  const createdAt = new Date(String(r.created_at));
  const updatedAt = new Date(String(r.updated_at));

  return (
    <div className="container py-10">
      <div className="card p-7">
        <div className="pageMeta">Note</div>
        <div className="mt-2 text-[20px] font-semibold tracking-[-0.02em]">{title}</div>
        <div className="mono mt-2">
          {visibility} · 创建于 {createdAt.toLocaleString()} · 更新于{" "}
          {updatedAt.toLocaleString()}
        </div>

        {tags.length ? (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <span key={t} className="tag">
                {t}
              </span>
            ))}
          </div>
        ) : null}

        <div className="mt-6 rounded-[6px] border border-[color:var(--border)] bg-[color:var(--surface)] p-5">
          <pre className="whitespace-pre-wrap break-words font-sans text-[14px] leading-[1.8]">
            {content}
          </pre>
        </div>
      </div>
    </div>
  );
}

