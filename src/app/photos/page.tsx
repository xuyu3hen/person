import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Images } from "lucide-react";

import { Footer } from "@/components/Footer";
import { TopNav } from "@/components/TopNav";
import { ensureSchema, getSql } from "@/lib/db";
import { getSiteContentSafe } from "@/lib/site-content";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "相册",
  description: "按相册浏览照片集。",
};

type AlbumRow = {
  id: string;
  title: string;
  description: string;
  coverUrl: string | null;
  photoCount: number;
  createdAt: Date;
};

export default async function PhotosPage() {
  const siteContent = (await getSiteContentSafe()).content;

  await ensureSchema();
  const sql = getSql();
  const result = await sql`
    SELECT
      a.id,
      a.title,
      a.description,
      a.created_at,
      COALESCE(
        a.cover_url,
        (
          SELECT p.url FROM journal_photos p
          WHERE p.album_id = a.id
          ORDER BY p.sort_order, p.created_at
          LIMIT 1
        )
      ) AS cover_url,
      (
        SELECT COUNT(*)::int FROM journal_photos p
        WHERE p.album_id = a.id
      ) AS photo_count
    FROM journal_albums a
    WHERE a.visibility = 'public'
    ORDER BY a.created_at DESC;
  `;

  const albums: AlbumRow[] = result.rows.map((row) => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r.id),
      title: String(r.title),
      description: r.description ? String(r.description) : "",
      coverUrl: r.cover_url ? String(r.cover_url) : null,
      photoCount: Number(r.photo_count ?? 0),
      createdAt: new Date(String(r.created_at)),
    };
  });

  return (
    <div className="appShell flex min-h-[100svh] flex-col">
      <TopNav siteContent={siteContent} />
      <main className="flex-1">
        <div className="container pb-20">
          <div className="pageHeader">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-col gap-2.5">
                <div className="pageMeta">Photo Albums</div>
                <h1 className="pageTitle">相册</h1>
              </div>
              <Link href="/timeline/" className="button">
                浏览时间流
              </Link>
            </div>
            <p className="pageLead">
              按相册分组浏览照片，记录旅途、日常与那些值得留存的瞬间。
            </p>
          </div>

          <div className="mt-8">
            {albums.length ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {albums.map((album) => (
                  <Link
                    key={album.id}
                    href={`/photos/${album.id}`}
                    className="card group overflow-hidden transition-colors hover:border-[color:var(--border-strong)]"
                  >
                    <div className="relative aspect-[4/3] border-b border-[color:var(--border)] bg-[color:var(--surface)]">
                      {album.coverUrl ? (
                        <Image
                          src={album.coverUrl}
                          alt={album.title}
                          fill
                          unoptimized
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 360px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[color:var(--faint)]">
                          <Images size={24} />
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <div className="flex items-baseline justify-between gap-3">
                        <div className="text-[14.5px] font-medium tracking-[-0.01em]">
                          {album.title}
                        </div>
                        <span className="mono shrink-0">
                          {album.photoCount} 张
                        </span>
                      </div>
                      {album.description ? (
                        <div className="mt-1.5 line-clamp-2 text-[12.5px] leading-6 text-[color:var(--muted)]">
                          {album.description}
                        </div>
                      ) : null}
                      <div className="mt-3 border-t border-[color:var(--border)] pt-2 font-mono text-[10.5px] text-[color:var(--faint)]">
                        {album.createdAt.toLocaleDateString()}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="empty">暂无公开相册</div>
            )}
          </div>
        </div>
      </main>
      <Footer siteContent={siteContent} />
    </div>
  );
}
