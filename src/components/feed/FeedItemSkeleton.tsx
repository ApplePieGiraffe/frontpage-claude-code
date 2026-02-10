import { cn } from "@/lib/utils/cn";
import type { LayoutPreference } from "@/lib/supabase/types";

interface FeedItemSkeletonProps {
  layout: LayoutPreference;
}

export default function FeedItemSkeleton({ layout }: FeedItemSkeletonProps) {
  if (layout === "compact") {
    return <CompactSkeleton />;
  }

  if (layout === "cards" || layout === "magazine") {
    return <CardSkeleton />;
  }

  return <ListSkeleton />;
}

function ListSkeleton() {
  return (
    <div
      className="flex gap-3 rounded-lg border border-border-subtle bg-surface p-4"
      role="status"
      aria-label="Loading feed item"
    >
      {/* Unread dot placeholder */}
      <div className="flex shrink-0 items-start pt-1.5">
        <span className="block h-2 w-2 animate-pulse rounded-full bg-bg-tertiary" />
      </div>

      <div className="min-w-0 flex-1">
        {/* Title */}
        <div className="h-5 w-3/4 animate-pulse rounded-md bg-bg-tertiary" />

        {/* Source + time */}
        <div className="mt-2 flex items-center gap-2">
          <div className="h-4 w-4 animate-pulse rounded-sm bg-bg-tertiary" />
          <div className="h-3.5 w-24 animate-pulse rounded-md bg-bg-tertiary" />
          <div className="h-3.5 w-16 animate-pulse rounded-md bg-bg-tertiary" />
        </div>

        {/* Excerpt */}
        <div className="mt-2 space-y-1.5">
          <div className="h-3.5 w-full animate-pulse rounded-md bg-bg-tertiary" />
          <div className="h-3.5 w-2/3 animate-pulse rounded-md bg-bg-tertiary" />
        </div>
      </div>
    </div>
  );
}

function CompactSkeleton() {
  return (
    <div
      className="flex items-center gap-3 px-3 py-2"
      role="status"
      aria-label="Loading feed item"
    >
      <span className="block h-1.5 w-1.5 animate-pulse rounded-full bg-bg-tertiary" />
      <div className="h-4 flex-1 animate-pulse rounded-md bg-bg-tertiary" />
      <div className="hidden h-3.5 w-20 animate-pulse rounded-md bg-bg-tertiary sm:block" />
      <div className="h-3.5 w-14 animate-pulse rounded-md bg-bg-tertiary" />
    </div>
  );
}

function CardSkeleton() {
  return (
    <div
      className="flex flex-col overflow-hidden rounded-lg border border-border-subtle bg-surface shadow-sm"
      role="status"
      aria-label="Loading feed item"
    >
      {/* Image placeholder */}
      <div className="aspect-[16/9] w-full animate-pulse bg-bg-tertiary" />

      <div className="flex flex-1 flex-col p-4">
        {/* Title */}
        <div className="h-5 w-3/4 animate-pulse rounded-md bg-bg-tertiary" />

        {/* Source + time */}
        <div className="mt-2 flex items-center gap-2">
          <div className="h-4 w-4 animate-pulse rounded-sm bg-bg-tertiary" />
          <div className="h-3.5 w-24 animate-pulse rounded-md bg-bg-tertiary" />
          <div className="h-3.5 w-16 animate-pulse rounded-md bg-bg-tertiary" />
        </div>

        {/* Excerpt */}
        <div className="mt-3 space-y-1.5">
          <div className="h-3.5 w-full animate-pulse rounded-md bg-bg-tertiary" />
          <div className="h-3.5 w-2/3 animate-pulse rounded-md bg-bg-tertiary" />
        </div>
      </div>
    </div>
  );
}
