"use client";

import { cn } from "@/lib/utils/cn";

interface ActivityHeatmapProps {
  data: Record<string, number>;
}

export default function ActivityHeatmap({ data }: ActivityHeatmapProps) {
  // Generate last 52 weeks of dates
  const today = new Date();
  const weeks: string[][] = [];

  // Start from 52 weeks ago, aligned to Sunday
  const start = new Date(today);
  start.setDate(start.getDate() - 364);
  start.setDate(start.getDate() - start.getDay()); // Align to Sunday

  let currentWeek: string[] = [];
  const current = new Date(start);

  while (current <= today) {
    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
    currentWeek.push(current.toISOString().split("T")[0]);
    current.setDate(current.getDate() + 1);
  }
  if (currentWeek.length > 0) {
    weeks.push(currentWeek);
  }

  const maxCount = Math.max(1, ...Object.values(data));

  const getLevel = (count: number): number => {
    if (count === 0) return 0;
    if (count <= maxCount * 0.25) return 1;
    if (count <= maxCount * 0.5) return 2;
    if (count <= maxCount * 0.75) return 3;
    return 4;
  };

  const levelColors = [
    "bg-bg-tertiary",
    "bg-accent/20",
    "bg-accent/40",
    "bg-accent/60",
    "bg-accent",
  ];

  const dayLabels = ["", "Mon", "", "Wed", "", "Fri", ""];

  return (
    <div>
      <div className="flex gap-0.5">
        <div className="flex flex-col gap-0.5 pr-1">
          {dayLabels.map((label, i) => (
            <div
              key={i}
              className="flex h-[11px] items-center text-[9px] text-text-tertiary"
            >
              {label}
            </div>
          ))}
        </div>
        <div className="flex gap-0.5 overflow-hidden">
          {weeks.map((week, weekIndex) => (
            <div key={weekIndex} className="flex flex-col gap-0.5">
              {week.map((date) => {
                const count = data[date] || 0;
                const level = getLevel(count);
                return (
                  <div
                    key={date}
                    className={cn(
                      "h-[11px] w-[11px] rounded-[2px]",
                      levelColors[level]
                    )}
                    title={`${date}: ${count} articles`}
                    aria-label={`${date}: ${count} articles read`}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-end gap-1 text-[9px] text-text-tertiary">
        <span>Less</span>
        {levelColors.map((color, i) => (
          <div
            key={i}
            className={cn("h-[11px] w-[11px] rounded-[2px]", color)}
          />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
