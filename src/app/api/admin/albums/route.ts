import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAdminCookieName, verifyAdminSessionCookieValue } from "@/lib/admin-auth";
import { ensureSchema, getSql } from "@/lib/db";

export const runtime = "nodejs";

function assertAdmin(req: NextRequest) {
  const cookie = req.cookies.get(getAdminCookieName())?.value;
  if (!verifyAdminSessionCookieValue(cookie)) {
    throw Object.assign(new Error("Unauthorized"), { status: 401 });
  }
}

function toAlbum(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    title: String(row.title),
    description: row.description ? String(row.description) : "",
    coverUrl: row.cover_url ? String(row.cover_url) : null,
    displayCoverUrl: row.display_cover ? String(row.display_cover) : null,
    visibility: String(row.visibility),
    photoCount: Number(row.photo_count ?? 0),
    createdAt: new Date(String(row.created_at)).toISOString(),
    updatedAt: new Date(String(row.updated_at)).toISOString(),
  };
}

export async function GET(req: NextRequest) {
  try {
    assertAdmin(req);
    await ensureSchema();
    const sql = getSql();

    const result = await sql`
      SELECT
        a.id,
        a.title,
        a.description,
        a.cover_url,
        a.visibility,
        a.created_at,
        a.updated_at,
        COALESCE(
          a.cover_url,
          (
            SELECT p.url FROM journal_photos p
            WHERE p.album_id = a.id
            ORDER BY p.sort_order, p.created_at
            LIMIT 1
          )
        ) AS display_cover,
        (
          SELECT COUNT(*)::int FROM journal_photos p
          WHERE p.album_id = a.id
        ) AS photo_count
      FROM journal_albums a
      ORDER BY a.created_at DESC;
    `;

    return NextResponse.json(
      result.rows.map((r) => toAlbum(r as Record<string, unknown>))
    );
  } catch (e: unknown) {
    const status =
      e && typeof e === "object" && "status" in e
        ? Number((e as Record<string, unknown>).status)
        : 500;
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Internal error" },
      { status }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    assertAdmin(req);
    await ensureSchema();
    const sql = getSql();

    const body = await req.json().catch(() => null);
    if (!body || !String(body.title ?? "").trim()) {
      throw Object.assign(new Error("Missing required field: title"), {
        status: 400,
      });
    }

    const id = randomUUID();
    const now = new Date().toISOString();
    const visibility = body.visibility === "public" ? "public" : "private";

    const result = await sql`
      INSERT INTO journal_albums (id, title, description, cover_url, visibility, created_at, updated_at)
      VALUES (
        ${id},
        ${String(body.title).trim()},
        ${String(body.description ?? "")},
        ${null},
        ${visibility},
        ${now}::timestamptz,
        ${now}::timestamptz
      )
      RETURNING id, title, description, cover_url, visibility, created_at, updated_at,
        NULL::text AS display_cover, 0::int AS photo_count;
    `;

    return NextResponse.json(
      toAlbum(result.rows[0] as Record<string, unknown>),
      { status: 201 }
    );
  } catch (e: unknown) {
    const status =
      e && typeof e === "object" && "status" in e
        ? Number((e as Record<string, unknown>).status)
        : 500;
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Internal error" },
      { status }
    );
  }
}
