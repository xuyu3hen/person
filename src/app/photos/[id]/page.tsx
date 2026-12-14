import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { AlbumGallery } from "@/components/AlbumGallery";
import type { GalleryPhoto } from "@/components/AlbumGallery";
import { ensureSchema, getSql } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  try {
    await ensureSchema();
    const sql = getSql();
    const result = await sql`
      SELECT title, description FROM journal_albums
      WHERE id = ${id} AND visibility = 'public';
    `;
    if (!result.rows.length) return { title: "相册" };
    const r = result.rows[0] as Record<string, unknown>;
    return {
      title: String(r.title),
      description: r.description ? String(r.description) : "相册",
    };
  } catch {
    return { title: "相册" };
  }
}

export default async function AlbumDetailPage({ params }: PageProps) {
  const { id } = await params;
  await ensureSchema();
  const sql = getSql();

  const albumResult = await sql`
    SELECT id, title, description, created_at, updated_at
    FROM journal_albums
    WHERE id = ${id} AND visibility = 'public';
  `;

  if (!albumResult.rows.length) notFound();

  const albumRow = albumResult.rows[0] as Record<string, unknown>;
  const album = {
    id: String(albumRow.id),
    title: String(albumRow.title),
    description: albumRow.description ? String(albumRow.description) : "",
    createdAt: new Date(String(albumRow.created_at)),
    updatedAt: new Date(String(albumRow.updated_at)),
  };

  const photosResult = await sql`
    SELECT id, url, caption
    FROM journal_photos
    WHERE album_id = ${id}
    ORDER BY sort_order, created_at;
  `;

  const photos: GalleryPhoto[] = photosResult.rows.map((row) => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r.id),
      url: String(r.url),
      caption: r.caption ? String(r.caption) : "",
    };
  });

  return (
    <div className="appShell container py-10">
      <Link
        href="/photos"
        className="inline-flex items-center gap-1.5 text-sm text-[color:var(--muted)] transition-colors hover:text-[color:var(--accent)]"
      >
        <ArrowLeft size={14} />
        返回相册
      </Link>

      <div className="mt-6">
        <div className="sectionEyebrow">Photo Album</div>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">
          {album.title}
        </h1>
        {album.description ? (
          <p className="mt-2 max-w-2xl text-sm leading-7 text-[color:var(--muted)]">
            {album.description}
          </p>
        ) : null}
        <div className="mt-3 text-[11px] font-mono text-[color:var(--muted)]">
          {photos.length} 张照片 · 创建于 {album.createdAt.toLocaleDateString()}
        </div>
      </div>

      <div className="mt-8">
        {photos.length ? (
          <AlbumGallery photos={photos} />
        ) : (
          <div className="panelInset rounded-2xl p-10 text-center text-sm text-[color:var(--muted)]">
            这个相册还没有照片
          </div>
        )}
      </div>
    </div>
  );
}
