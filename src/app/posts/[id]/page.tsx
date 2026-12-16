import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { Footer } from "@/components/Footer";
import { MarkdownContent } from "@/components/MarkdownContent";
import { TopNav } from "@/components/TopNav";
import { formatDayTime } from "@/lib/date-format";
import { ensureSchema, getSql } from "@/lib/db";
import { getSiteContentSafe } from "@/lib/site-content";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function PostDetailPage({ params }: PageProps) {
  const { id } = await params;
  const siteContent = (await getSiteContentSafe()).content;

  await ensureSchema();
  const sql = getSql();
  const result = await sql`
    SELECT id, title, content, tags, created_at, updated_at
    FROM journal_notes
    WHERE id = ${id} AND visibility = 'public';
  `;

  if (!result.rows.length) notFound();

  const r = result.rows[0] as Record<string, unknown>;
  const title = String(r.title);
  const content = String(r.content);
  const tags = Array.isArray(r.tags) ? (r.tags as string[]) : [];
  const createdAt = new Date(String(r.created_at));
  const updatedAt = new Date(String(r.updated_at));

  return (
    <div className="appShell flex min-h-[100svh] flex-col">
      <TopNav siteContent={siteContent} />
      <main className="flex-1">
        <div className="container pb-20">
          <div className="pt-8">
            <Link
              href="/timeline/?type=article"
              className="inline-flex items-center gap-1.5 text-[12px] text-[color:var(--muted)] underline-offset-4 transition-colors hover:text-[color:var(--text)] hover:underline"
            >
              <ArrowLeft size={13} />
              返回时间流
            </Link>
          </div>

          <article className="mx-auto max-w-3xl">
            <header className="pageHeader">
              <div className="pageMeta">Article</div>
              <h1 className="pageTitle">{title}</h1>
              <div className="mono">
                发布于 {formatDayTime(createdAt)} · 更新于 {formatDayTime(updatedAt)}
              </div>
              {tags.length ? (
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {tags.map((t) => (
                    <span key={t} className="tag">
                      {t}
                    </span>
                  ))}
                </div>
              ) : null}
            </header>

            <div className="prose mt-8">
              <MarkdownContent content={content} />
            </div>
          </article>
        </div>
      </main>
      <Footer siteContent={siteContent} />
    </div>
  );
}
