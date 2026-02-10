"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { MobileNav } from "./MobileNav";
import { GuestBanner } from "./GuestBanner";
import type { CategoryWithCounts, FeedWithCounts } from "@/lib/supabase/types";

interface DashboardShellProps {
  categories: CategoryWithCounts[];
  feeds: FeedWithCounts[];
  totalUnread: number;
  user: { email: string; displayName?: string } | null;
  isGuest: boolean;
  layoutPreference: string;
  children: React.ReactNode;
}

export function DashboardShell({
  categories,
  feeds,
  totalUnread,
  user,
  isGuest,
  layoutPreference,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [layoutMode, setLayoutMode] = useState(layoutPreference);

  return (
    <div className="flex min-h-screen flex-col bg-bg-primary">
      {isGuest && <GuestBanner />}
      <Header
        user={user}
        isGuest={isGuest}
        layoutMode={layoutMode}
        onLayoutChange={setLayoutMode}
        onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
      />
      <div className="flex flex-1 pt-14">
        <Sidebar
          categories={categories}
          feeds={feeds}
          currentPath={pathname}
          totalUnread={totalUnread}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />
        <main
          id="main-content"
          className="flex-1 overflow-y-auto pb-20 md:ml-[260px] md:pb-0"
        >
          <div className="mx-auto max-w-feed p-4 md:p-6">
            {children}
          </div>
        </main>
      </div>
      <MobileNav currentPath={pathname} />
    </div>
  );
}
