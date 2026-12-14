"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Github, GitBranch, ExternalLink } from "lucide-react";

interface ContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

interface SourceResult {
  username: string;
  total: number;
  days: ContributionDay[];
}

interface ContributionsPayload {
  github: SourceResult | null;
  gitee: SourceResult | null;
  errors: { github: string | null; gitee: string | null };
}

function getLevelColor(level: number): string {
  const colors = [
    "var(--border)", // 0 - no contributions
    "color-mix(in srgb, var(--accent) 25%, transparent)", // 1
    "color-mix(in srgb, var(--accent) 50%, transparent)", // 2
    "color-mix(in srgb, var(--accent) 75%, transparent)", // 3
    "var(--accent)", // 4
  ];
  return colors[level] ?? colors[0];
}

function getMonthLabels(days: ContributionDay[]): { label: string; col: number }[] {
  const months: { label: string; col: number }[] = [];
  const monthNames = [
    "1月", "2月", "3月", "4月", "5月", "6月",
    "7月", "8月", "9月", "10月", "11月", "12月",
  ];
  let lastMonth = -1;
  days.forEach((day, i) => {
    const month = new Date(day.date + "T00:00:00").getMonth();
    if (isNaN(month) || month < 0 || month > 11) return;
    if (month !== lastMonth) {
      months.push({ label: monthNames[month], col: Math.floor(i / 7) });
      lastMonth = month;
    }
  });
  return months;
}

const dayLabels = ["", "一", "", "三", "", "五", ""];

function HeatmapPanel({
  title,
  href,
  data,
  error,
  icon,
}: {
  title: string;
  href: string;
  data: SourceResult | null;
  error: string | null;
  icon: ReactNode;
}) {
  const days = useMemo(() => data?.days ?? [], [data]);

  const weeks = useMemo(() => {
    const w: ContributionDay[][] = [];
    for (let i = 0; i < days.length; i += 7) {
      w.push(days.slice(i, i + 7));
    }
    return w;
  }, [days]);

  const monthLabels = useMemo(() => getMonthLabels(days), [days]);

  return (
    <div className="card relative mx-auto w-full max-w-3xl overflow-hidden p-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--accent)_58%,transparent),transparent)] opacity-70"
      />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
          <span className="text-[color:var(--accent)]">{icon}</span>
          {title}
        </h3>
        <div className="flex items-center gap-3">
          {data ? (
            <span className="text-[11.5px] text-[color:var(--muted)]">
              过去一年{" "}
              <span className="text-[color:var(--accent)] font-medium">
                {data.total}
              </span>{" "}
              次贡献
            </span>
          ) : null}
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className="text-[color:var(--muted)] hover:text-[color:var(--accent)] transition-colors"
          >
            <ExternalLink size={13} />
          </a>
        </div>
      </div>

      {!data ? (
        <p className="text-xs text-[color:var(--muted)]">
          {error ? "数据暂时获取失败，请稍后重试。" : "暂无数据。"}
        </p>
      ) : (
        <>
          <div className="panelInset overflow-x-auto rounded-[22px] px-3 py-4 -mx-1">
            <div className="inline-flex flex-col gap-0.5 min-w-[680px]">
              <div className="flex ml-8 mb-0.5">
                {monthLabels.map((m, i) => {
                  const nextCol =
                    i < monthLabels.length - 1 ? monthLabels[i + 1].col : 53;
                  const span = Math.max(nextCol - m.col, 1);
                  const width = isNaN(span) ? 12 : span * 12;
                  return (
                    <div
                      key={`ml-${i}-${m.label}`}
                      className="text-[9px] text-[color:var(--muted)]"
                      style={{ width: `${width}px` }}
                    >
                      {m.label}
                    </div>
                  );
                })}
              </div>

              <div className="flex gap-0.5">
                <div className="flex flex-col gap-0.5 mr-1.5">
                  {dayLabels.map((label, i) => (
                    <div
                      key={i}
                      className="text-[9px] text-[color:var(--muted)] h-[10px] leading-[10px]"
                    >
                      {label}
                    </div>
                  ))}
                </div>

                <div className="flex gap-0.5">
                  {weeks.map((week, wi) => (
                    <div key={wi} className="flex flex-col gap-0.5">
                      {week.map((day, di) => (
                        <motion.div
                          key={`${wi}-${di}`}
                          initial={{ opacity: 0, scale: 0 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{
                            delay: (wi * 7 + di) * 0.001,
                            duration: 0.15,
                          }}
                          className="w-[10px] h-[10px] rounded-sm"
                          style={{ backgroundColor: getLevelColor(day.level) }}
                          title={`${day.date}: ${day.count} contributions`}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-1.5 mt-3">
            <span className="text-[9px] text-[color:var(--muted)]">少</span>
            {[0, 1, 2, 3, 4].map((level) => (
              <div
                key={level}
                className="w-[10px] h-[10px] rounded-sm"
                style={{ backgroundColor: getLevelColor(level) }}
              />
            ))}
            <span className="text-[9px] text-[color:var(--muted)]">多</span>
          </div>
        </>
      )}
    </div>
  );
}

export function ContributionGraphs() {
  const [payload, setPayload] = useState<ContributionsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch("/api/contributions");
        if (!res.ok) throw new Error("Failed");
        const json = (await res.json()) as ContributionsPayload;
        setPayload(json);
      } catch {
        setPayload({
          github: null,
          gitee: null,
          errors: { github: "请求失败", gitee: "请求失败" },
        });
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="container sectionPad flex flex-col gap-5">
        {["GitHub", "Gitee"].map((name) => (
          <div
            key={name}
            className="card mx-auto w-full max-w-3xl p-5 animate-pulse"
          >
            <div className="h-4 w-28 bg-[color:var(--border)] rounded mb-3" />
            <div className="h-[100px] w-full bg-[color:var(--border)] rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="container sectionPad flex flex-col gap-5">
      <HeatmapPanel
        title="GitHub 活跃度"
        href="https://github.com/xuyu3hen"
        data={payload?.github ?? null}
        error={payload?.errors.github ?? null}
        icon={<Github size={16} />}
      />
      <HeatmapPanel
        title="Gitee 活跃度"
        href="https://gitee.com/xu-yuchen00"
        data={payload?.gitee ?? null}
        error={payload?.errors.gitee ?? null}
        icon={<GitBranch size={16} />}
      />
    </div>
  );
}
