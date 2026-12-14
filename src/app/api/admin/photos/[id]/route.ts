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

function errorResponse(e: unknown) {
  const status =
    e && typeof e === "object" && "status" in e
      ? Number((e as Record<string, unknown>).status)
      : 500;
  return NextResponse.json(
    { error: e instanceof Error ? e.message : "Internal error" },
    { status }
  );
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    assertAdmin(req);
    await ensureSchema();
    const sql = getSql();
    const { id } = await params;

    const body = await req.json().catch(() => null);
    if (!body) {
      throw Object.assign(new Error("Invalid request body"), { status: 400 });
    }

    const current = await sql`
      SELECT album_id, caption, taken_at, sort_order
      FROM journal_photos
      WHERE id = ${id};
    `;
    if (current.rows.length === 0) {
      return NextResponse.json({ error: "Photo not found" }, { status: 404 });
    }

    const row = current.rows[0] as Record<string, unknown>;
    const albumId = body.albumId ? String(body.albumId) : String(row.album_id);
    const caption =
      body.caption !== undefined
        ? String(body.caption)
        : row.caption
          ? String(row.caption)
          : "";
    const takenAt =
      body.takenAt !== undefined
        ? body.takenAt
          ? String(body.takenAt)
          : null
        : row.taken_at
          ? String(row.taken_at).slice(0, 10)
          : null;
    const sortOrder =
      body.sortOrder !== undefined
        ? Number(body.sortOrder) || 0
        : Number(row.sort_order) || 0;

    const now = new Date().toISOString();
    const result = await sql`
      UPDATE journal_photos
      SET
        album_id = ${albumId},
        caption = ${caption},
        taken_at = ${takenAt}::date,
        sort_order = ${sortOrder},
        updated_at = ${now}::timestamptz
      WHERE id = ${id}
      RETURNING id, album_id, url, caption, taken_at, sort_order, created_at, updated_at;
    `;

    const r = result.rows[0] as Record<string, unknown>;
    return NextResponse.json({
      id: String(r.id),
      albumId: String(r.album_id),
      url: String(r.url),
      caption: r.caption ? String(r.caption) : "",
      takenAt: r.taken_at ? String(r.taken_at).slice(0, 10) : null,
      sortOrder: Number(r.sort_order ?? 0),
      createdAt: new Date(String(r.created_at)).toISOString(),
      updatedAt: new Date(String(r.updated_at)).toISOString(),
    });
  } catch (e: unknown) {
    return errorResponse(e);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    assertAdmin(req);
    await ensureSchema();
    const sql = getSql();
    const { id } = await params;

    const result = await sql`
      DELETE FROM journal_photos
      WHERE id = ${id}
      RETURNING album_id, url;
    `;

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Photo not found" }, { status: 404 });
    }

    const removed = result.rows[0] as Record<string, unknown>;
    const now = new Date().toISOString();
    await sql`
      UPDATE journal_albums
      SET cover_url = NULL, updated_at = ${now}::timestamptz
      WHERE id = ${String(removed.album_id)} AND cover_url = ${String(removed.url)};
    `;

    return NextResponse.json({ ok: true });
  } catch (e: unknown) {
    return errorResponse(e);
  }
}
