"use client";

import { List, AlignJustify, LayoutGrid, Newspaper } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface LayoutSwitcherProps {
  mode: string;
  onChange: (mode: string) => void;
}

const layouts = [
  { id: "list", icon: List, label: "List view" },
  { id: "compact", icon: AlignJustify, label: "Compact view" },
  { id: "cards", icon: LayoutGrid, label: "Cards view" },
  { id: "magazine", icon: Newspaper, label: "Magazine view" },
] as const;

export function LayoutSwitcher({ mode, onChange }: LayoutSwitcherProps) {
  return (
    <div
      className="flex items-center rounded-lg border border-border-default bg-bg-secondary"
      role="radiogroup"
      aria-label="Layout view"
    >
      {layouts.map(({ id, icon: Icon, label }) => {
        const isActive = mode === id;
        return (
          <button
            key={id}
            onClick={() => onChange(id)}
            role="radio"
            aria-checked={isActive}
            aria-label={label}
            className={cn(
              "p-1.5 transition-colors first:rounded-l-[7px] last:rounded-r-[7px]",
              isActive
                ? "bg-accent text-white"
                : "text-text-tertiary hover:text-text-secondary hover:bg-bg-tertiary"
            )}
          >
            <Icon className="h-4 w-4" />
          </button>
        );
      })}
    </div>
  );
}
