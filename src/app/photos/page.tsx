import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Images } from "lucide-react";

import { ensureSchema, getSql } from "@/lib/db";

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
    <div className="appShell container py-10">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-[color:var(--muted)] transition-colors hover:text-[color:var(--accent)]"
      >
        <ArrowLeft size={14} />
        返回首页
      </Link>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="sectionEyebrow">Photo Albums</div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">相册</h1>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-[color:var(--muted)]">
            按相册分组浏览照片，记录旅途、日常与那些值得留存的瞬间。
          </p>
        </div>
        <Link href="/posts" className="button text-xs">
          浏览文章
        </Link>
      </div>

      <div className="mt-8">
        {albums.length ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {albums.map((album) => (
              <Link
                key={album.id}
                href={`/photos/${album.id}`}
                className="card group overflow-hidden"
              >
                <div className="relative aspect-[4/3] bg-[color:color-mix(in_srgb,var(--panel)_70%,transparent)]">
                  {album.coverUrl ? (
                    <Image
                      src={album.coverUrl}
                      alt={album.title}
                      fill
                      unoptimized
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 360px"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[color:var(--muted)]">
                      <Images size={28} />
                    </div>
                  )}
                  <span className="absolute right-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] text-white/90 backdrop-blur">
                    {album.photoCount} 张
                  </span>
                </div>
                <div className="p-4">
                  <div className="text-base font-semibold tracking-tight">
                    {album.title}
                  </div>
                  {album.description ? (
                    <div className="mt-1 line-clamp-2 text-xs leading-6 text-[color:var(--muted)]">
                      {album.description}
                    </div>
                  ) : null}
                  <div className="mt-2 text-[11px] font-mono text-[color:var(--muted)]">
                    {album.createdAt.toLocaleDateString()}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="panelInset rounded-2xl p-10 text-center text-sm text-[color:var(--muted)]">
            暂无公开相册
          </div>
        )}
      </div>
    </div>
  );
}
