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

function toPhoto(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    albumId: String(row.album_id),
    url: String(row.url),
    caption: row.caption ? String(row.caption) : "",
    takenAt: row.taken_at ? String(row.taken_at).slice(0, 10) : null,
    sortOrder: Number(row.sort_order ?? 0),
    createdAt: new Date(String(row.created_at)).toISOString(),
    updatedAt: new Date(String(row.updated_at)).toISOString(),
  };
}

export async function GET(req: NextRequest) {
  try {
    assertAdmin(req);
    await ensureSchema();
    const sql = getSql();

    const albumId = new URL(req.url).searchParams.get("albumId");

    const result = albumId
      ? await sql`
          SELECT id, album_id, url, caption, taken_at, sort_order, created_at, updated_at
          FROM journal_photos
          WHERE album_id = ${albumId}
          ORDER BY sort_order, created_at;
        `
      : await sql`
          SELECT id, album_id, url, caption, taken_at, sort_order, created_at, updated_at
          FROM journal_photos
          ORDER BY created_at DESC;
        `;

    return NextResponse.json(
      result.rows.map((r) => toPhoto(r as Record<string, unknown>))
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
    const albumId = String(body?.albumId ?? "");
    const url = String(body?.url ?? "");

    if (!albumId || !url) {
      throw Object.assign(new Error("albumId and url are required"), {
        status: 400,
      });
    }

    const album = await sql`SELECT id FROM journal_albums WHERE id = ${albumId};`;
    if (album.rows.length === 0) {
      return NextResponse.json({ error: "Album not found" }, { status: 404 });
    }

    const id = randomUUID();
    const now = new Date().toISOString();
    const takenAt = body?.takenAt ? String(body.takenAt) : null;

    const result = await sql`
      INSERT INTO journal_photos (id, album_id, url, caption, taken_at, sort_order, created_at, updated_at)
      VALUES (
        ${id},
        ${albumId},
        ${url},
        ${String(body?.caption ?? "")},
        ${takenAt}::date,
        ${Number(body?.sortOrder) || 0},
        ${now}::timestamptz,
        ${now}::timestamptz
      )
      RETURNING id, album_id, url, caption, taken_at, sort_order, created_at, updated_at;
    `;

    return NextResponse.json(
      toPhoto(result.rows[0] as Record<string, unknown>),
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
