"use client";

import dynamic from "next/dynamic";
import { BarChart3, Flame, BookOpen, TrendingUp } from "lucide-react";

const ReadingChart = dynamic(() => import("./ReadingChart"), { ssr: false });
const CategoryBreakdown = dynamic(() => import("./CategoryBreakdown"), {
  ssr: false,
});
const ActivityHeatmap = dynamic(() => import("./ActivityHeatmap"), {
  ssr: false,
});

interface AnalyticsContentProps {
  chartData: Array<{ date: string; read: number; bookmark: number }>;
  categoryData: Array<{ name: string; value: number }>;
  heatmapData: Record<string, number>;
  streak: number;
  totalRead: number;
}

export function AnalyticsContent({
  chartData,
  categoryData,
  heatmapData,
  streak,
  totalRead,
}: AnalyticsContentProps) {
  const avgPerDay =
    chartData.length > 0
      ? Math.round(
          chartData.reduce((sum, d) => sum + d.read, 0) / chartData.length
        )
      : 0;

  return (
    <div>
      <div className="mb-8">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-accent" />
          <h1 className="text-xl font-semibold text-text-primary">
            Reading Analytics
          </h1>
        </div>
        <p className="mt-1 text-sm text-text-secondary">
          Track your reading habits and discover patterns.
        </p>
      </div>

      {/* Stats cards */}
      <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-border-default bg-surface p-4">
          <div className="flex items-center gap-2 text-text-tertiary">
            <BookOpen className="h-4 w-4" />
            <span className="text-xs font-medium uppercase tracking-wide">
              Articles Read
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-text-primary">
            {totalRead}
          </p>
          <p className="text-xs text-text-tertiary">Last 30 days</p>
        </div>

        <div className="rounded-xl border border-border-default bg-surface p-4">
          <div className="flex items-center gap-2 text-text-tertiary">
            <Flame className="h-4 w-4 text-warning" />
            <span className="text-xs font-medium uppercase tracking-wide">
              Streak
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-text-primary">
            {streak}
            <span className="ml-1 text-sm font-normal text-text-tertiary">
              days
            </span>
          </p>
          <p className="text-xs text-text-tertiary">Consecutive reading days</p>
        </div>

        <div className="rounded-xl border border-border-default bg-surface p-4">
          <div className="flex items-center gap-2 text-text-tertiary">
            <TrendingUp className="h-4 w-4" />
            <span className="text-xs font-medium uppercase tracking-wide">
              Daily Average
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-text-primary">
            {avgPerDay}
          </p>
          <p className="text-xs text-text-tertiary">Articles per day</p>
        </div>

        <div className="rounded-xl border border-border-default bg-surface p-4">
          <div className="flex items-center gap-2 text-text-tertiary">
            <BarChart3 className="h-4 w-4" />
            <span className="text-xs font-medium uppercase tracking-wide">
              Top Category
            </span>
          </div>
          <p className="mt-2 truncate text-lg font-bold text-text-primary">
            {categoryData[0]?.name || "—"}
          </p>
          <p className="text-xs text-text-tertiary">
            {categoryData[0]?.value || 0} articles
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="space-y-6">
        <div className="rounded-xl border border-border-default bg-surface p-5">
          <h2 className="mb-4 text-sm font-semibold text-text-primary">
            Reading Activity
          </h2>
          <ReadingChart data={chartData} />
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-border-default bg-surface p-5">
            <h2 className="mb-4 text-sm font-semibold text-text-primary">
              Category Breakdown
            </h2>
            <CategoryBreakdown data={categoryData} />
          </div>

          <div className="rounded-xl border border-border-default bg-surface p-5">
            <h2 className="mb-4 text-sm font-semibold text-text-primary">
              Activity Heatmap
            </h2>
            <ActivityHeatmap data={heatmapData} />
          </div>
        </div>
      </div>
    </div>
  );
}
