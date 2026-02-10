"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface ReadingChartProps {
  data: Array<{ date: string; read: number; bookmark: number }>;
}

export default function ReadingChart({ data }: ReadingChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-text-tertiary">
        No reading data yet. Start reading articles to see your activity.
      </div>
    );
  }

  const formattedData = data.map((d) => ({
    ...d,
    label: new Date(d.date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
  }));

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={formattedData}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "var(--color-text-tertiary)" }}
            tickLine={false}
            axisLine={{ stroke: "var(--color-border)" }}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "var(--color-text-tertiary)" }}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--color-surface)",
              border: "1px solid var(--color-border)",
              borderRadius: "8px",
              fontSize: "13px",
            }}
          />
          <Bar
            dataKey="read"
            fill="var(--color-accent)"
            radius={[4, 4, 0, 0]}
            name="Read"
          />
          <Bar
            dataKey="bookmark"
            fill="var(--color-warning)"
            radius={[4, 4, 0, 0]}
            name="Bookmarked"
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
