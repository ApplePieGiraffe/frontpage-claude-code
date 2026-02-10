"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { cn } from "@/lib/utils/cn";
import FeedItemCard from "./FeedItemCard";
import FeedItemSkeleton from "./FeedItemSkeleton";
import FeedGrid from "./FeedGrid";
import FeedMagazine from "./FeedMagazine";
import type { FeedItemWithMeta, LayoutPreference } from "@/lib/supabase/types";

const PAGE_SIZE = 20;

interface FeedItemListProps {
  initialItems: FeedItemWithMeta[];
  totalCount: number;
  feedId?: string;
  categoryId?: string;
  layout: LayoutPreference;
}

export default function FeedItemList({
  initialItems,
  totalCount,
  feedId,
  categoryId,
  layout,
}: FeedItemListProps) {
  const [items, setItems] = useState<FeedItemWithMeta[]>(initialItems);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(initialItems.length < totalCount);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Reset when props change
  useEffect(() => {
    setItems(initialItems);
    setHasMore(initialItems.length < totalCount);
  }, [initialItems, totalCount]);

  const loadMore = useCallback(async () => {
    if (isLoading || !hasMore) return;
    setIsLoading(true);

    try {
      const params = new URLSearchParams({
        offset: String(items.length),
        limit: String(PAGE_SIZE),
      });
      if (feedId) params.set("feedId", feedId);
      if (categoryId) params.set("categoryId", categoryId);

      const response = await fetch(`/api/feeds/fetch?${params.toString()}`);
      if (!response.ok) throw new Error("Failed to load more items");

      const data = await response.json();
      const newItems: FeedItemWithMeta[] = data.items || [];

      setItems((prev) => {
        const existingIds = new Set(prev.map((i) => i.id));
        const deduplicated = newItems.filter((i: FeedItemWithMeta) => !existingIds.has(i.id));
        return [...prev, ...deduplicated];
      });

      setHasMore(items.length + newItems.length < totalCount);
    } catch (error) {
      console.error("Failed to load more feed items:", error);
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, hasMore, items.length, feedId, categoryId, totalCount]);

  // IntersectionObserver for infinite scroll
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadMore();
        }
      },
      { rootMargin: "200px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore]);

  const handleMarkRead = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, is_read: true } : item
      )
    );
  };

  // Empty state
  if (items.length === 0 && !isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="mb-4 rounded-full bg-bg-tertiary p-4">
          <svg
            className="h-8 w-8 text-text-tertiary"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
            />
          </svg>
        </div>
        <h3 className="text-lg font-semibold text-text-primary">
          No items yet
        </h3>
        <p className="mt-1 max-w-sm text-sm text-text-secondary">
          Items from your subscribed feeds will appear here once they are
          fetched.
        </p>
      </div>
    );
  }

  // Cards layout
  if (layout === "cards") {
    return (
      <div>
        <FeedGrid>
          {items.map((item) => (
            <FeedItemCard
              key={item.id}
              item={item}
              layout={layout}
              onMarkRead={handleMarkRead}
            />
          ))}
        </FeedGrid>
        {isLoading && (
          <div className="mt-4">
            <FeedGrid>
              {Array.from({ length: 3 }).map((_, i) => (
                <FeedItemSkeleton key={`skeleton-${i}`} layout={layout} />
              ))}
            </FeedGrid>
          </div>
        )}
        {hasMore && <div ref={sentinelRef} className="h-1" />}
      </div>
    );
  }

  // Magazine layout
  if (layout === "magazine") {
    return (
      <div>
        <FeedMagazine>
          {items.map((item) => (
            <FeedItemCard
              key={item.id}
              item={item}
              layout={layout}
              onMarkRead={handleMarkRead}
            />
          ))}
        </FeedMagazine>
        {isLoading && (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <FeedItemSkeleton key={`skeleton-${i}`} layout={layout} />
            ))}
          </div>
        )}
        {hasMore && <div ref={sentinelRef} className="h-1" />}
      </div>
    );
  }

  // List and Compact layouts (vertical stack)
  return (
    <div>
      <div className={cn("flex flex-col", layout === "compact" ? "gap-0.5" : "gap-3")}>
        {items.map((item) => (
          <FeedItemCard
            key={item.id}
            item={item}
            layout={layout}
            onMarkRead={handleMarkRead}
          />
        ))}
      </div>
      {isLoading && (
        <div className={cn("mt-3 flex flex-col", layout === "compact" ? "gap-0.5" : "gap-3")}>
          {Array.from({ length: 3 }).map((_, i) => (
            <FeedItemSkeleton key={`skeleton-${i}`} layout={layout} />
          ))}
        </div>
      )}
      {hasMore && <div ref={sentinelRef} className="h-1" />}
    </div>
  );
}
