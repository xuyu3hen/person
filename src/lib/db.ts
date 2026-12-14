import { neon } from "@neondatabase/serverless";

function getDatabaseUrl() {
  return (
    process.env.DATABASE_URL ??
    process.env.POSTGRES_URL ??
    process.env.POSTGRES_PRISMA_URL ??
    process.env.POSTGRES_URL_NON_POOLING ??
    ""
  );
}

type SqlClient = (
  strings: TemplateStringsArray,
  ...values: unknown[]
) => Promise<{ rows: unknown[] }>;

let cachedSql: SqlClient | undefined;

let schemaEnsured: Promise<void> | null = null;

export function getSql() {
  if (cachedSql) return cachedSql;
  const url = getDatabaseUrl();
  if (!url) {
    throw new Error(
      "Database is not configured. Set DATABASE_URL (Neon/Vercel Postgres) in environment variables."
    );
  }
  cachedSql = neon(url, { fullResults: true }) as unknown as SqlClient;
  return cachedSql;
}

export async function ensureSchema() {
  if (schemaEnsured) return schemaEnsured;
  schemaEnsured = (async () => {
    const sql = getSql();
    await sql`
      CREATE TABLE IF NOT EXISTS journal_notes (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        visibility TEXT NOT NULL CHECK (visibility IN ('private','public')),
        tags JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_at TIMESTAMPTZ NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL
      );
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS journal_dailies (
        id TEXT PRIMARY KEY,
        date DATE UNIQUE NOT NULL,
        weight FLOAT,
        masturbated BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL
      );
    `;

    try {
      await sql`ALTER TABLE journal_dailies ADD COLUMN masturbated BOOLEAN NOT NULL DEFAULT FALSE`;
    } catch {
      // column likely exists, ignore
    }

    await sql`
      CREATE INDEX IF NOT EXISTS journal_notes_visibility_created_at_idx
      ON journal_notes (visibility, created_at DESC);
    `;

    await sql`
      CREATE INDEX IF NOT EXISTS journal_dailies_date_idx
      ON journal_dailies (date DESC);
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS journal_documents (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        type TEXT NOT NULL, -- e.g., 'resume', 'certificate', 'other'
        file_url TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL
      );
    `;

    await sql`
      CREATE INDEX IF NOT EXISTS journal_documents_type_created_at_idx
      ON journal_documents (type, created_at DESC);
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS journal_diary (
        id TEXT PRIMARY KEY,
        date DATE NOT NULL,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        mood TEXT DEFAULT '',
        weather TEXT DEFAULT '',
        tags JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_at TIMESTAMPTZ NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL
      );
    `;

    await sql`
      CREATE INDEX IF NOT EXISTS journal_diary_date_idx
      ON journal_diary (date DESC);
    `;

    try {
      await sql`ALTER TABLE journal_diary ADD COLUMN photos JSONB NOT NULL DEFAULT '[]'::jsonb`;
    } catch {
      // column likely exists, ignore
    }

    await sql`
      CREATE TABLE IF NOT EXISTS journal_albums (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        cover_url TEXT,
        visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private','public')),
        created_at TIMESTAMPTZ NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL
      );
    `;

    await sql`
      CREATE INDEX IF NOT EXISTS journal_albums_visibility_created_at_idx
      ON journal_albums (visibility, created_at DESC);
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS journal_photos (
        id TEXT PRIMARY KEY,
        album_id TEXT NOT NULL REFERENCES journal_albums(id) ON DELETE CASCADE,
        url TEXT NOT NULL,
        caption TEXT NOT NULL DEFAULT '',
        taken_at DATE,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL
      );
    `;

    await sql`
      CREATE INDEX IF NOT EXISTS journal_photos_album_sort_idx
      ON journal_photos (album_id, sort_order, created_at);
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS journal_todos (
        id TEXT PRIMARY KEY,
        text TEXT NOT NULL,
        done BOOLEAN NOT NULL DEFAULT FALSE,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL
      );
    `;

    await sql`
      CREATE INDEX IF NOT EXISTS journal_todos_sort_created_idx
      ON journal_todos (sort_order, created_at);
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS journal_site_content (
        key TEXT PRIMARY KEY,
        value JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL
      );
    `;
  })();
  return schemaEnsured;
}
