"use client";

import { useMemo, useState } from "react";
import {
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ComposedChart,
  Legend,
} from "recharts";
import { subDays, subMonths, subYears, isAfter, parseISO, format } from "date-fns";

export type DailyData = {
  id: string;
  date: string;
  weight: number | null;
  masturbated: boolean;
};

export function DailyChart({ data }: { data: DailyData[] }) {
  const [range, setRange] = useState<"week" | "month" | "year" | "all">("month");

  // Filter and sort data ascending (oldest to newest)
  const chartData = useMemo(() => {
    let filtered = [...data];
    const now = new Date();

    if (range !== "all") {
      let thresholdDate: Date;
      if (range === "week") thresholdDate = subDays(now, 7);
      else if (range === "month") thresholdDate = subMonths(now, 1);
      else thresholdDate = subYears(now, 1);

      filtered = filtered.filter((d) => isAfter(parseISO(d.date), thresholdDate));
    }

    return filtered.sort((a, b) => a.date.localeCompare(b.date)).map(d => ({
      ...d,
      displayDate: format(parseISO(d.date), "MM-dd"),
    }));
  }, [data, range]);

  // Calculate min and max weight for better Y-axis scaling
  const weightDomain = useMemo(() => {
    const weights = chartData.map(d => d.weight).filter((w): w is number => w !== null);
    if (weights.length === 0) return [0, 100];
    const min = Math.min(...weights);
    const max = Math.max(...weights);
    return [Math.max(0, Math.floor(min - 2)), Math.ceil(max + 2)];
  }, [chartData]);

  if (data.length === 0) {
    return <div className="empty">暂无足够的数据生成图表</div>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="text-[12px] font-medium text-[color:var(--muted)]">数据趋势</h3>
        <div className="seg">
          {(["week", "month", "year", "all"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`segItem ${range === r ? "segItemActive" : ""}`}
            >
              {r === "week" ? "近7天" : r === "month" ? "近1月" : r === "year" ? "近1年" : "全部"}
            </button>
          ))}
        </div>
      </div>

      <div className="-ml-4 mt-2 h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="2 4" vertical={false} stroke="currentColor" className="opacity-10" />
            <XAxis 
              dataKey="displayDate" 
              axisLine={false} 
              tickLine={false} 
              tick={{ fontSize: 11, fill: "var(--muted)" }} 
              dy={10}
            />
            <YAxis 
              yAxisId="weight" 
              domain={weightDomain} 
              axisLine={false} 
              tickLine={false} 
              tick={{ fontSize: 11, fill: "var(--muted)" }} 
              dx={-10}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: "var(--panel)",
                borderColor: "var(--border-strong)",
                borderRadius: "6px",
                boxShadow: "none",
                fontSize: "12px"
              }}
              labelStyle={{ fontWeight: 500, marginBottom: "6px", color: "var(--text)" }}
              formatter={(value: unknown, name: unknown) => {
                if (name === "weight") return [value ? `${value} kg` : "未记录", "体重"];
                return [value as string | number, String(name)];
              }}
              labelFormatter={(label) => `日期: ${label}`}
            />
            <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "10px", color: "var(--muted)" }} />
            <Line 
              yAxisId="weight" 
              type="monotone" 
              dataKey="weight" 
              name="体重 (kg)" 
              stroke="var(--accent)" 
              strokeWidth={2}
              dot={{ r: 3, strokeWidth: 1 }}
              activeDot={{ r: 4, strokeWidth: 0 }}
              connectNulls={true}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
