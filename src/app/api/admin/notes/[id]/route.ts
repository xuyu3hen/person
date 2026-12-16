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

function sanitizeNote(input: unknown) {
  const obj = (input && typeof input === "object"
    ? (input as Record<string, unknown>)
    : {}) as Record<string, unknown>;
  const title = typeof obj.title === "string" ? obj.title.trim() : "";
  const content = typeof obj.content === "string" ? obj.content : "";
  const visibility = obj.visibility === "public" ? "public" : "private";
  const tags = Array.isArray(obj.tags)
    ? (obj.tags as unknown[])
        .filter((t) => typeof t === "string")
        .map((t) => (t as string).trim())
        .filter(Boolean)
        .slice(0, 20)
    : [];
  const entryDate =
    typeof obj.entryDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(obj.entryDate)
      ? obj.entryDate
      : null;

  if (!title) throw Object.assign(new Error("title is required"), { status: 400 });
  if (title.length > 200)
    throw Object.assign(new Error("title is too long"), { status: 400 });
  if (content.length > 200_000)
    throw Object.assign(new Error("content is too long"), { status: 400 });

  return { title, content, visibility, tags, entryDate };
}

function getErrorStatus(e: unknown) {
  if (e && typeof e === "object" && "status" in e) {
    const s = (e as { status?: unknown }).status;
    if (typeof s === "number") return s;
  }
  return 500;
}

function getErrorMessage(e: unknown) {
  return e instanceof Error ? e.message : "Internal error";
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    assertAdmin(req);
    const { id } = await params;
    await ensureSchema();
    const sql = getSql();
    const result = await sql`
      SELECT id, title, content, visibility, tags, COALESCE(to_char(entry_date, 'YYYY-MM-DD'), to_char(created_at AT TIME ZONE 'Asia/Shanghai', 'YYYY-MM-DD')) AS entry_date, created_at, updated_at
      FROM journal_notes
      WHERE id = ${id};
    `;
    if (!result.rows.length) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const r = result.rows[0] as Record<string, unknown>;
    return NextResponse.json({
      id: String(r.id),
      title: String(r.title),
      content: String(r.content),
      visibility: r.visibility === "public" ? "public" : "private",
      tags: Array.isArray(r.tags) ? (r.tags as string[]) : [],
      entryDate: r.entry_date ? String(r.entry_date).slice(0, 10) : null,
      createdAt: new Date(String(r.created_at)).toISOString(),
      updatedAt: new Date(String(r.updated_at)).toISOString(),
    });
  } catch (e: unknown) {
    return NextResponse.json({ error: getErrorMessage(e) }, { status: getErrorStatus(e) });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    assertAdmin(req);
    const { id } = await params;
    const body = await req.json().catch(() => null);
    const cleaned = sanitizeNote(body);
    await ensureSchema();
    const sql = getSql();
    const now = new Date().toISOString();

    const result = await sql`
      UPDATE journal_notes
      SET title = ${cleaned.title},
          content = ${cleaned.content},
          visibility = ${cleaned.visibility},
          tags = ${JSON.stringify(cleaned.tags)}::jsonb,
          entry_date = COALESCE(${cleaned.entryDate}::date, entry_date, (now() AT TIME ZONE 'Asia/Shanghai')::date),
          updated_at = ${now}::timestamptz
      WHERE id = ${id}
      RETURNING id, title, content, visibility, tags, COALESCE(to_char(entry_date, 'YYYY-MM-DD'), to_char(created_at AT TIME ZONE 'Asia/Shanghai', 'YYYY-MM-DD')) AS entry_date, created_at, updated_at;
    `;

    if (!result.rows.length) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const r = result.rows[0] as Record<string, unknown>;
    return NextResponse.json({
      id: String(r.id),
      title: String(r.title),
      content: String(r.content),
      visibility: r.visibility === "public" ? "public" : "private",
      tags: Array.isArray(r.tags) ? (r.tags as string[]) : [],
      entryDate: r.entry_date ? String(r.entry_date).slice(0, 10) : null,
      createdAt: new Date(String(r.created_at)).toISOString(),
      updatedAt: new Date(String(r.updated_at)).toISOString(),
    });
  } catch (e: unknown) {
    return NextResponse.json({ error: getErrorMessage(e) }, { status: getErrorStatus(e) });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    assertAdmin(req);
    const { id } = await params;
    await ensureSchema();
    const sql = getSql();
    const result = await sql`
      DELETE FROM journal_notes
      WHERE id = ${id}
      RETURNING id;
    `;
    if (!result.rows.length) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (e: unknown) {
    return NextResponse.json({ error: getErrorMessage(e) }, { status: getErrorStatus(e) });
  }
}
