"use client";

import { useState, useTransition } from "react";
import { Sparkles, Check, ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import Link from "next/link";
import { markCategoryRead } from "@/actions/reading";
import type { FeedItemWithMeta } from "@/lib/supabase/types";

interface CategoryGroup {
  categoryId: string;
  categoryName: string;
  items: FeedItemWithMeta[];
}

interface DigestContentProps {
  groups: CategoryGroup[];
  totalItems: number;
  userId: string | null;
  guestSessionId: string | null;
}

export function DigestContent({
  groups,
  totalItems,
}: DigestContentProps) {
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(
    new Set(groups.map((g) => g.categoryName))
  );
  const [summaries, setSummaries] = useState<Map<string, string>>(new Map());
  const [loadingSummary, setLoadingSummary] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const toggleGroup = (name: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const handleMarkCategoryRead = (categoryId: string) => {
    startTransition(async () => {
      await markCategoryRead(categoryId);
    });
  };

  const generateSummary = async (categoryName: string, items: FeedItemWithMeta[]) => {
    setLoadingSummary(categoryName);
    try {
      const titles = items
        .slice(0, 10)
        .map((i) => i.title)
        .join("; ");
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          feedItemId: items[0]?.id,
        }),
      });
      const data = await res.json();
      if (data.summary) {
        setSummaries((prev) => new Map(prev).set(categoryName, data.summary));
      }
    } catch {
      // Ignore
    } finally {
      setLoadingSummary(null);
    }
  };

  // Top 5 highlights
  const topItems = groups
    .flatMap((g) => g.items)
    .filter((i) => !i.is_read)
    .sort(
      (a, b) =>
        new Date(b.published_at || b.created_at).getTime() -
        new Date(a.published_at || a.created_at).getTime()
    )
    .slice(0, 5);

  return (
    <div>
      <div className="mb-8">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-accent" />
          <h1 className="text-xl font-semibold text-text-primary">
            Your Digest
          </h1>
        </div>
        <p className="mt-1 text-sm text-text-secondary">
          {totalItems} items across {groups.length} categories
        </p>
      </div>

      {/* Top highlights */}
      {topItems.length > 0 && (
        <div className="mb-8">
          <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-text-tertiary">
            Top Highlights
          </h2>
          <div className="space-y-2">
            {topItems.map((item) => {
              const feedTitle = item.feed.custom_title || item.feed.title;
              return (
                <Link
                  key={item.id}
                  href={`/reader/${item.id}`}
                  className="flex items-start gap-3 rounded-lg border border-border-subtle bg-surface p-3 transition-colors hover:border-border-default"
                >
                  <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-accent" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-text-primary line-clamp-1">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-text-tertiary">
                      {feedTitle}
                      {item.published_at && (
                        <>
                          {" · "}
                          {formatDistanceToNow(new Date(item.published_at), {
                            addSuffix: true,
                          })}
                        </>
                      )}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Category groups */}
      <div className="space-y-4">
        {groups.map((group) => {
          const unreadCount = group.items.filter((i) => !i.is_read).length;
          const isExpanded = expandedGroups.has(group.categoryName);
          const summary = summaries.get(group.categoryName);

          return (
            <div
              key={group.categoryName}
              className="rounded-xl border border-border-default bg-surface"
            >
              <div className="flex items-center justify-between p-4">
                <button
                  onClick={() => toggleGroup(group.categoryName)}
                  className="flex items-center gap-2 text-left"
                >
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4 text-text-tertiary" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-text-tertiary" />
                  )}
                  <h3 className="font-semibold text-text-primary">
                    {group.categoryName}
                  </h3>
                  <span className="rounded-full bg-bg-tertiary px-2 py-0.5 text-xs text-text-secondary">
                    {group.items.length}
                  </span>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent">
                      {unreadCount} new
                    </span>
                  )}
                </button>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      generateSummary(group.categoryName, group.items)
                    }
                    disabled={loadingSummary === group.categoryName}
                    className="rounded-md p-1.5 text-text-tertiary hover:bg-bg-secondary hover:text-accent"
                    aria-label={`Summarize ${group.categoryName}`}
                  >
                    {loadingSummary === group.categoryName ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    onClick={() => handleMarkCategoryRead(group.categoryId)}
                    disabled={isPending || unreadCount === 0}
                    className="rounded-md p-1.5 text-text-tertiary hover:bg-bg-secondary hover:text-success disabled:opacity-50"
                    aria-label={`Mark ${group.categoryName} as read`}
                  >
                    <Check className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {summary && (
                <div className="border-t border-border-subtle px-4 py-3">
                  <p className="text-sm italic text-text-secondary">
                    {summary}
                  </p>
                </div>
              )}

              {isExpanded && (
                <div className="border-t border-border-subtle">
                  {group.items.slice(0, 10).map((item) => {
                    const feedTitle =
                      item.feed.custom_title || item.feed.title;
                    return (
                      <Link
                        key={item.id}
                        href={`/reader/${item.id}`}
                        className="flex items-start gap-3 border-b border-border-subtle px-4 py-3 last:border-b-0 hover:bg-bg-secondary"
                      >
                        {!item.is_read && (
                          <div className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-sm ${item.is_read ? "text-text-secondary" : "font-medium text-text-primary"} line-clamp-1`}
                          >
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-xs text-text-tertiary">
                            {feedTitle}
                            {item.published_at && (
                              <>
                                {" · "}
                                {formatDistanceToNow(
                                  new Date(item.published_at),
                                  { addSuffix: true }
                                )}
                              </>
                            )}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                  {group.items.length > 10 && (
                    <div className="px-4 py-2 text-center">
                      <Link
                        href={`/category/${group.categoryId}`}
                        className="text-xs text-accent hover:text-accent-hover"
                      >
                        View all {group.items.length} items
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
