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

// TEMP PREVIEW SHIM: local PGlite database used only for screenshots.
const importDynamic = new Function("m", "return import(m)") as (
  m: string
) => Promise<{
  PGlite: new (path: string) => {
    waitReady: Promise<void>;
    query: (
      text: string,
      params?: unknown[]
    ) => Promise<{ rows: unknown[] }>;
  };
}>;

function createPreviewSql(): SqlClient {
  let dbPromise:
    | Promise<{
        waitReady: Promise<void>;
        query: (
          text: string,
          params?: unknown[]
        ) => Promise<{ rows: unknown[] }>;
      }>
    | undefined;

  const getDb = () => {
    if (!dbPromise) {
      dbPromise = importDynamic(
        "file:///workspace/person-kvpnerk5/node_modules/@electric-sql/pglite/dist/index.js"
      ).then(async ({ PGlite }) => {
        const db = new PGlite("/tmp/person-pgdata");
        await db.waitReady;
        return db;
      });
    }
    return dbPromise;
  };

  return async (strings, ...values) => {
    let text = strings[0];
    for (let i = 0; i < values.length; i++) {
      text += `$${i + 1}${strings[i + 1]}`;
    }
    const db = await getDb();
    const result = await db.query(text, values);
    return { rows: result.rows };
  };
}

export function getSql() {
  if (cachedSql) return cachedSql;
  if (process.env.PREVIEW_PGLITE === "1") {
    cachedSql = createPreviewSql();
    return cachedSql;
  }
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

    // 笔记/文章的记录日期，保存时自动写入
    try {
      await sql`ALTER TABLE journal_notes ADD COLUMN entry_date DATE`;
    } catch {
      // column likely exists, ignore
    }

    // 历史数据修复：缺失日期按创建时间（站点时区）回填，幂等
    await sql`
      UPDATE journal_notes
      SET entry_date = (created_at AT TIME ZONE 'Asia/Shanghai')::date
      WHERE entry_date IS NULL;
    `;

    try {
      await sql`
        UPDATE journal_diary
        SET date = (created_at AT TIME ZONE 'Asia/Shanghai')::date
        WHERE date IS NULL;
      `;
    } catch {
      // date 列不可为空时无匹配行，忽略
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
