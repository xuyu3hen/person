import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { AlbumGallery } from "@/components/AlbumGallery";
import type { GalleryPhoto } from "@/components/AlbumGallery";
import { Footer } from "@/components/Footer";
import { TopNav } from "@/components/TopNav";
import { ensureSchema, getSql } from "@/lib/db";
import { getSiteContentSafe } from "@/lib/site-content";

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
  const siteContent = (await getSiteContentSafe()).content;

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
    <div className="appShell flex min-h-[100svh] flex-col">
      <TopNav siteContent={siteContent} />
      <main className="flex-1">
        <div className="container pb-20">
          <div className="pt-8">
            <Link
              href="/photos"
              className="inline-flex items-center gap-1.5 text-[12px] text-[color:var(--muted)] underline-offset-4 transition-colors hover:text-[color:var(--text)] hover:underline"
            >
              <ArrowLeft size={13} />
              返回相册
            </Link>
          </div>

          <div className="pageHeader">
            <div className="pageMeta">Photo Album</div>
            <h1 className="pageTitle">{album.title}</h1>
            {album.description ? (
              <p className="pageLead">{album.description}</p>
            ) : null}
            <div className="mono">
              {photos.length} 张照片 · 创建于{" "}
              {album.createdAt.toLocaleDateString()}
            </div>
          </div>

          <div className="mt-8">
            {photos.length ? (
              <AlbumGallery photos={photos} />
            ) : (
              <div className="empty">这个相册还没有照片</div>
            )}
          </div>
        </div>
      </main>
      <Footer siteContent={siteContent} />
    </div>
  );
}
