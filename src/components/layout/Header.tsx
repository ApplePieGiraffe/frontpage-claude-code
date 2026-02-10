"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Menu,
  Search,
  Plus,
  RefreshCw,
  Sun,
  Moon,
  LogOut,
  FileDown,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { useTheme } from "@/components/providers/ThemeProvider";
import { LayoutSwitcher } from "./LayoutSwitcher";
import { AddFeedDialog } from "./AddFeedDialog";

interface HeaderProps {
  user: { email: string; displayName?: string } | null;
  isGuest: boolean;
  layoutMode: string;
  onLayoutChange: (mode: string) => void;
  onMenuToggle: () => void;
  categories?: Array<{ id: string; name: string }>;
}

export function Header({
  user,
  isGuest,
  layoutMode,
  onLayoutChange,
  onMenuToggle,
  categories = [],
}: HeaderProps) {
  const router = useRouter();
  const { setTheme, resolvedTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    }
  };

  const handleRefresh = useCallback(async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      await fetch("/api/feeds/refresh", { method: "POST" });
      router.refresh();
    } catch {
      // Silently handle refresh errors
    } finally {
      setIsRefreshing(false);
    }
  }, [isRefreshing, router]);

  const handleThemeToggle = () => {
    if (resolvedTheme === "dark") {
      setTheme("light");
    } else {
      setTheme("dark");
    }
  };

  const handleExportOPML = async () => {
    setShowUserMenu(false);
    try {
      const response = await fetch("/api/opml/export");
      if (!response.ok) throw new Error("Export failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "frontpage-feeds.opml";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // Handle export error silently
    }
  };

  const handleSignOut = async () => {
    setShowUserMenu(false);
    router.push("/api/auth/signout");
  };

  // Close user menu on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target as Node)
      ) {
        setShowUserMenu(false);
      }
    };
    if (showUserMenu) {
      document.addEventListener("mousedown", handler);
    }
    return () => document.removeEventListener("mousedown", handler);
  }, [showUserMenu]);

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border-default bg-bg-primary px-4">
        {/* Mobile menu toggle */}
        <button
          onClick={onMenuToggle}
          className="rounded-md p-1.5 text-text-secondary hover:bg-bg-tertiary hover:text-text-primary transition-colors md:hidden"
          aria-label="Toggle navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Logo */}
        <Link
          href="/feed"
          className="text-lg font-semibold text-text-primary tracking-tight hidden sm:block"
        >
          Frontpage
        </Link>

        {/* Search bar */}
        <form
          onSubmit={handleSearch}
          className="relative flex-1 max-w-md mx-auto"
          role="search"
        >
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-tertiary pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search articles..."
            aria-label="Search articles"
            className={cn(
              "w-full rounded-lg border border-border-default bg-bg-secondary py-1.5 pl-9 pr-3 text-sm",
              "text-text-primary placeholder:text-text-tertiary",
              "focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent",
              "transition-colors"
            )}
          />
        </form>

        {/* Actions */}
        <div className="flex items-center gap-1">
          {/* Add feed */}
          <button
            onClick={() => setShowAddDialog(true)}
            className="rounded-md p-2 text-text-secondary hover:bg-bg-tertiary hover:text-text-primary transition-colors"
            aria-label="Add new feed"
          >
            <Plus className="h-5 w-5" />
          </button>

          {/* Refresh */}
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className={cn(
              "rounded-md p-2 text-text-secondary hover:bg-bg-tertiary hover:text-text-primary transition-colors",
              isRefreshing && "opacity-50 cursor-not-allowed"
            )}
            aria-label="Refresh feeds"
          >
            <RefreshCw
              className={cn("h-5 w-5", isRefreshing && "animate-spin")}
            />
          </button>

          {/* Layout switcher - hidden on mobile */}
          <div className="hidden md:flex">
            <LayoutSwitcher mode={layoutMode} onChange={onLayoutChange} />
          </div>

          {/* User menu / Sign up */}
          {isGuest ? (
            <Link
              href="/signup"
              className="ml-2 rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent-hover transition-colors"
            >
              Sign Up
            </Link>
          ) : (
            <div className="relative ml-1" ref={userMenuRef}>
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2 rounded-md p-1.5 text-text-secondary hover:bg-bg-tertiary hover:text-text-primary transition-colors"
                aria-label="User menu"
                aria-expanded={showUserMenu}
                aria-haspopup="true"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-subtle text-accent text-xs font-semibold">
                  {user?.displayName?.[0]?.toUpperCase() ||
                    user?.email?.[0]?.toUpperCase() ||
                    "U"}
                </div>
              </button>

              {/* Dropdown */}
              {showUserMenu && (
                <div
                  className="absolute right-0 top-full mt-1 w-56 rounded-lg border border-border-default bg-surface shadow-lg py-1 z-50"
                  role="menu"
                >
                  <div className="px-3 py-2 border-b border-border-subtle">
                    <p className="text-sm font-medium text-text-primary truncate">
                      {user?.displayName || "User"}
                    </p>
                    <p className="text-xs text-text-tertiary truncate">
                      {user?.email}
                    </p>
                  </div>

                  <button
                    onClick={handleThemeToggle}
                    className="flex w-full items-center gap-3 px-3 py-2 text-sm text-text-secondary hover:bg-bg-tertiary transition-colors"
                    role="menuitem"
                  >
                    {resolvedTheme === "dark" ? (
                      <Sun className="h-4 w-4" />
                    ) : (
                      <Moon className="h-4 w-4" />
                    )}
                    <span>
                      {resolvedTheme === "dark"
                        ? "Switch to Light"
                        : "Switch to Dark"}
                    </span>
                  </button>

                  <button
                    onClick={handleExportOPML}
                    className="flex w-full items-center gap-3 px-3 py-2 text-sm text-text-secondary hover:bg-bg-tertiary transition-colors"
                    role="menuitem"
                  >
                    <FileDown className="h-4 w-4" />
                    <span>Export OPML</span>
                  </button>

                  <div className="my-1 border-t border-border-subtle" />

                  <button
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-3 px-3 py-2 text-sm text-text-secondary hover:bg-bg-tertiary transition-colors"
                    role="menuitem"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Add Feed Dialog */}
      <AddFeedDialog
        open={showAddDialog}
        onClose={() => setShowAddDialog(false)}
        categories={categories}
      />
    </>
  );
}
