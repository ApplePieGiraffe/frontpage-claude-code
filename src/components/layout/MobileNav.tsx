"use client";

import Link from "next/link";
import {
  Newspaper,
  Compass,
  Sparkles,
  Bookmark,
  BarChart3,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface MobileNavProps {
  currentPath: string;
}

const navItems = [
  { href: "/feed", label: "Feed", icon: Newspaper },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/digest", label: "Digest", icon: Sparkles },
  { href: "/saved", label: "Saved", icon: Bookmark },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
] as const;

export function MobileNav({ currentPath }: MobileNavProps) {
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-border-default bg-bg-primary md:hidden"
      aria-label="Mobile navigation"
    >
      <div className="flex items-center justify-around">
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive =
            currentPath === href || currentPath.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex flex-col items-center gap-0.5 px-3 py-2 text-xs transition-colors",
                isActive
                  ? "text-accent font-medium"
                  : "text-text-tertiary hover:text-text-secondary"
              )}
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
