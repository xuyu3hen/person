import Link from "next/link";

import { Footer } from "@/components/Footer";
import { TopNav } from "@/components/TopNav";
import { formatDay } from "@/lib/date-format";
import { ensureSchema, getSql } from "@/lib/db";
import { getSiteContentSafe } from "@/lib/site-content";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function PostsPage() {
  const siteContent = (await getSiteContentSafe()).content;

  await ensureSchema();
  const sql = getSql();
  const result = await sql`
    SELECT id, title, tags, created_at
    FROM journal_notes
    WHERE visibility = 'public'
    ORDER BY created_at DESC;
  `;

  const posts = result.rows.map((r) => {
    const row = r as Record<string, unknown>;
    return {
      id: String(row.id),
      title: String(row.title),
      tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
      createdAt: new Date(String(row.created_at)),
    };
  });

  return (
    <div className="appShell flex min-h-[100svh] flex-col">
      <TopNav siteContent={siteContent} />
      <main className="flex-1">
        <div className="container pb-20">
          <div className="pageHeader">
            <div className="pageMeta">Writing</div>
            <h1 className="pageTitle">文章</h1>
            <p className="pageLead">
              公开文章列表（从日记后台的 public 笔记生成）。
            </p>
          </div>

          <div className="flex flex-col">
            {posts.length ? (
              posts.map((p) => (
                <Link
                  key={p.id}
                  href={`/posts/${p.id}`}
                  className="flex flex-col gap-2 border-b border-[color:var(--border)] py-5 transition-colors hover:bg-[color:var(--surface)] sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                >
                  <div className="min-w-0">
                    <div className="text-[15.5px] font-medium tracking-[-0.01em]">
                      {p.title}
                    </div>
                    {p.tags.length ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {p.tags.map((t) => (
                          <span key={t} className="tag">
                            {t}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                  <div className="mono shrink-0">
                    {formatDay(p.createdAt)}
                  </div>
                </Link>
              ))
            ) : (
              <div className="empty mt-6">暂无文章</div>
            )}
          </div>
        </div>
      </main>
      <Footer siteContent={siteContent} />
    </div>
  );
}
