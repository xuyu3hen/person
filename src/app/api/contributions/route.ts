import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Vercel Hobby 默认函数上限为 10s，两个数据源并行抓取需在其内完成
export const maxDuration = 10;

const GITHUB_USERNAME = "xuyu3hen";
const GITEE_USERNAME = "xu-yuchen00";

type ContributionDay = {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
};

type SourceResult = {
  username: string;
  total: number;
  days: ContributionDay[];
};

type ContributionsPayload = {
  github: SourceResult | null;
  gitee: SourceResult | null;
  errors: { github: string | null; gitee: string | null };
};

const CACHE_TTL_MS = 60 * 60 * 1000;
let cache: { at: number; payload: ContributionsPayload } | null = null;

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 8000
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function clampLevel(value: number): 0 | 1 | 2 | 3 | 4 {
  if (value <= 0) return 0;
  if (value >= 4) return 4;
  return value as 1 | 2 | 3;
}

async function fetchGitHub(): Promise<SourceResult> {
  const res = await fetchWithTimeout(
    `https://github-contributions-api.jogruber.de/v4/${GITHUB_USERNAME}?y=last`,
    { headers: { Accept: "application/json" } }
  );
  if (!res.ok) throw new Error(`GitHub API responded ${res.status}`);
  const json = (await res.json()) as {
    total?: { lastYear?: number };
    contributions?: { date?: string; count?: number; level?: number }[];
  };
  const rows = Array.isArray(json.contributions) ? json.contributions : [];
  const days = rows
    .filter((row) => typeof row.date === "string")
    .map((row) => ({
      date: String(row.date),
      count: typeof row.count === "number" ? row.count : 0,
      level: clampLevel(typeof row.level === "number" ? row.level : 0),
    }));
  if (!days.length) throw new Error("GitHub returned no contribution days");
  const total =
    typeof json.total?.lastYear === "number"
      ? json.total.lastYear
      : days.reduce((sum, day) => sum + day.count, 0);
  return { username: GITHUB_USERNAME, total, days };
}

const GITEE_LEVELS: Record<string, 0 | 1 | 2 | 3 | 4> = {
  less: 0,
  little: 1,
  some: 2,
  many: 3,
  much: 4,
};

async function fetchGitee(): Promise<SourceResult> {
  const res = await fetchWithTimeout(
    `https://gitee.com/${GITEE_USERNAME}`,
    {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
        "Accept-Language": "zh-CN,zh;q=0.9",
        Accept: "text/html,application/xhtml+xml",
      },
    }
  );
  if (!res.ok) throw new Error(`Gitee responded ${res.status}`);
  const html = await res.text();

  const days: ContributionDay[] = [];
  const boxPattern =
    /class='box ([a-z]+)' data-content='(\d+)个贡献：(\d{4}-\d{2}-\d{2})'/g;
  for (const match of html.matchAll(boxPattern)) {
    const level = GITEE_LEVELS[match[1]];
    const count = Number(match[2]);
    const date = match[3];
    if (level === undefined || !Number.isFinite(count) || !date) continue;
    days.push({ date, count, level });
  }
  if (!days.length) throw new Error("Gitee contribution data not found");

  const total = days.reduce((sum, day) => sum + day.count, 0);
  return { username: GITEE_USERNAME, total, days };
}

async function buildPayload(): Promise<ContributionsPayload> {
  const [github, gitee] = await Promise.allSettled([
    fetchGitHub(),
    fetchGitee(),
  ]);
  const errors: ContributionsPayload["errors"] = {
    github: null,
    gitee: null,
  };
  if (github.status === "rejected") {
    errors.github =
      github.reason instanceof Error ? github.reason.message : "GitHub 数据获取失败";
    console.error("Failed to load GitHub contributions:", github.reason);
  }
  if (gitee.status === "rejected") {
    errors.gitee =
      gitee.reason instanceof Error ? gitee.reason.message : "Gitee 数据获取失败";
    console.error("Failed to load Gitee contributions:", gitee.reason);
  }
  return {
    github: github.status === "fulfilled" ? github.value : null,
    gitee: gitee.status === "fulfilled" ? gitee.value : null,
    errors,
  };
}

export async function GET() {
  const now = Date.now();
  if (!cache || now - cache.at > CACHE_TTL_MS) {
    cache = { at: now, payload: await buildPayload() };
  }
  return NextResponse.json(cache.payload, {
    headers: {
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
