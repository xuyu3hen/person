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
    if (!body || !String(body.title ?? "").trim()) {
      throw Object.assign(new Error("Missing required field: title"), {
        status: 400,
      });
    }

    const now = new Date().toISOString();
    const visibility = body.visibility === "public" ? "public" : "private";
    const coverUrl = body.coverUrl ? String(body.coverUrl) : null;

    const result = await sql`
      UPDATE journal_albums
      SET
        title = ${String(body.title).trim()},
        description = ${String(body.description ?? "")},
        visibility = ${visibility},
        cover_url = ${coverUrl},
        updated_at = ${now}::timestamptz
      WHERE id = ${id}
      RETURNING
        id, title, description, cover_url, visibility, created_at, updated_at,
        COALESCE(
          cover_url,
          (
            SELECT p.url FROM journal_photos p
            WHERE p.album_id = ${id}
            ORDER BY p.sort_order, p.created_at
            LIMIT 1
          )
        ) AS display_cover,
        (
          SELECT COUNT(*)::int FROM journal_photos p
          WHERE p.album_id = ${id}
        ) AS photo_count;
    `;

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Album not found" }, { status: 404 });
    }

    const r = result.rows[0] as Record<string, unknown>;
    return NextResponse.json({
      id: String(r.id),
      title: String(r.title),
      description: r.description ? String(r.description) : "",
      coverUrl: r.cover_url ? String(r.cover_url) : null,
      displayCoverUrl: r.display_cover ? String(r.display_cover) : null,
      visibility: String(r.visibility),
      photoCount: Number(r.photo_count ?? 0),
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
      DELETE FROM journal_albums
      WHERE id = ${id}
      RETURNING id;
    `;

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Album not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (e: unknown) {
    return errorResponse(e);
  }
}
