"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import {
  Inbox,
  Bookmark,
  ChevronRight,
  GripVertical,
  Compass,
  BarChart3,
  Activity,
  X,
} from "lucide-react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { cn } from "@/lib/utils/cn";
import { reorderCategories } from "@/actions/categories";
import type { CategoryWithCounts, FeedWithCounts, HealthStatus } from "@/lib/supabase/types";

interface SidebarProps {
  categories: CategoryWithCounts[];
  feeds: FeedWithCounts[];
  currentPath: string;
  totalUnread: number;
  isOpen: boolean;
  onClose: () => void;
}

function HealthDot({ status }: { status: HealthStatus }) {
  return (
    <span
      className={cn(
        "inline-block h-2 w-2 rounded-full shrink-0",
        status === "active" && "bg-success",
        status === "stale" && "bg-warning",
        status === "error" && "bg-error"
      )}
      aria-label={`Feed health: ${status}`}
    />
  );
}

function UnreadBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="ml-auto shrink-0 min-w-[1.25rem] rounded-full bg-accent-subtle text-accent px-1.5 py-0.5 text-xs font-medium text-center">
      {count > 999 ? "999+" : count}
    </span>
  );
}

function FeedItem({
  feed,
  isActive,
}: {
  feed: FeedWithCounts;
  isActive: boolean;
}) {
  const displayTitle = feed.custom_title || feed.title;

  return (
    <Link
      href={`/feed/${feed.id}`}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors",
        "hover:bg-bg-tertiary",
        isActive
          ? "bg-accent-subtle text-accent font-medium"
          : "text-text-secondary"
      )}
    >
      <HealthDot status={feed.health_status} />
      {feed.favicon_url ? (
        <img
          src={feed.favicon_url}
          alt=""
          className="h-4 w-4 shrink-0 rounded-sm"
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = "none";
          }}
        />
      ) : (
        <span className="h-4 w-4 shrink-0" />
      )}
      <span className="truncate">{displayTitle}</span>
      <UnreadBadge count={feed.unread_count} />
    </Link>
  );
}

function SortableCategory({
  category,
  feeds,
  currentPath,
}: {
  category: CategoryWithCounts;
  feeds: FeedWithCounts[];
  currentPath: string;
}) {
  const [expanded, setExpanded] = useState(true);
  const categoryFeeds = feeds.filter((f) => f.category_id === category.id);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: category.id });

  const style = {
    transform: transform
      ? `translate3d(${transform.x}px, ${transform.y}px, 0)`
      : undefined,
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn("mb-1", isDragging && "opacity-50")}
    >
      <div className="flex items-center gap-1 group">
        <button
          className="p-0.5 text-text-tertiary hover:text-text-secondary cursor-grab active:cursor-grabbing"
          aria-label={`Drag to reorder ${category.name}`}
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex flex-1 items-center gap-1.5 rounded-md px-1 py-1.5 text-sm font-medium text-text-primary hover:bg-bg-tertiary transition-colors"
          aria-expanded={expanded}
          aria-controls={`category-feeds-${category.id}`}
        >
          <ChevronRight
            className={cn(
              "h-3.5 w-3.5 text-text-tertiary transition-transform",
              expanded && "rotate-90"
            )}
          />
          <span className="truncate">{category.name}</span>
          <UnreadBadge count={category.unread_count} />
        </button>
      </div>
      {expanded && (
        <div
          id={`category-feeds-${category.id}`}
          className="ml-5 mt-0.5 space-y-0.5"
          role="group"
          aria-label={`Feeds in ${category.name}`}
        >
          {categoryFeeds.length > 0 ? (
            categoryFeeds.map((feed) => (
              <FeedItem
                key={feed.id}
                feed={feed}
                isActive={currentPath === `/feed/${feed.id}`}
              />
            ))
          ) : (
            <p className="px-2 py-1 text-xs text-text-tertiary">No feeds</p>
          )}
        </div>
      )}
    </div>
  );
}

export function Sidebar({
  categories,
  feeds,
  currentPath,
  totalUnread,
  isOpen,
  onClose,
}: SidebarProps) {
  const [orderedCategories, setOrderedCategories] =
    useState<CategoryWithCounts[]>(categories);

  const uncategorizedFeeds = feeds.filter((f) => !f.category_id);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;

      const oldIndex = orderedCategories.findIndex((c) => c.id === active.id);
      const newIndex = orderedCategories.findIndex((c) => c.id === over.id);

      if (oldIndex === -1 || newIndex === -1) return;

      const reordered = arrayMove(orderedCategories, oldIndex, newIndex);
      setOrderedCategories(reordered);

      try {
        await reorderCategories(reordered.map((c) => c.id));
      } catch {
        // Revert on error
        setOrderedCategories(orderedCategories);
      }
    },
    [orderedCategories]
  );

  // Keep orderedCategories in sync with prop changes
  if (
    categories.length !== orderedCategories.length ||
    categories.some((c, i) => c.id !== orderedCategories[i]?.id)
  ) {
    setOrderedCategories(categories);
  }

  // Feed health summary
  const healthCounts = feeds.reduce(
    (acc, f) => {
      acc[f.health_status] = (acc[f.health_status] || 0) + 1;
      return acc;
    },
    {} as Record<HealthStatus, number>
  );

  const sidebarContent = (
    <>
      {/* Primary nav */}
      <nav aria-label="Primary navigation" className="space-y-1 px-3 pt-3">
        <Link
          href="/feed"
          aria-current={currentPath === "/feed" ? "page" : undefined}
          className={cn(
            "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
            "hover:bg-bg-tertiary",
            currentPath === "/feed"
              ? "bg-accent-subtle text-accent"
              : "text-text-primary"
          )}
        >
          <Inbox className="h-4 w-4" />
          <span>All Items</span>
          <UnreadBadge count={totalUnread} />
        </Link>
        <Link
          href="/saved"
          aria-current={currentPath === "/saved" ? "page" : undefined}
          className={cn(
            "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
            "hover:bg-bg-tertiary",
            currentPath === "/saved"
              ? "bg-accent-subtle text-accent"
              : "text-text-primary"
          )}
        >
          <Bookmark className="h-4 w-4" />
          <span>Saved</span>
        </Link>
      </nav>

      {/* Divider */}
      <div className="mx-3 my-3 border-t border-border-default" />

      {/* Categories with feeds */}
      <div className="flex-1 overflow-y-auto px-3">
        <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-text-tertiary">
          Categories
        </h2>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={orderedCategories.map((c) => c.id)}
            strategy={verticalListSortingStrategy}
          >
            {orderedCategories.map((category) => (
              <SortableCategory
                key={category.id}
                category={category}
                feeds={feeds}
                currentPath={currentPath}
              />
            ))}
          </SortableContext>
        </DndContext>

        {/* Uncategorized feeds */}
        {uncategorizedFeeds.length > 0 && (
          <div className="mt-3">
            <h3 className="mb-1.5 px-1 text-xs font-semibold uppercase tracking-wider text-text-tertiary">
              Uncategorized
            </h3>
            <div className="space-y-0.5">
              {uncategorizedFeeds.map((feed) => (
                <FeedItem
                  key={feed.id}
                  feed={feed}
                  isActive={currentPath === `/feed/${feed.id}`}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Divider */}
      <div className="mx-3 my-3 border-t border-border-default" />

      {/* Footer nav */}
      <nav aria-label="Secondary navigation" className="space-y-1 px-3 pb-3">
        {/* Feed health summary */}
        <div className="flex items-center gap-2 px-3 py-2 text-xs text-text-tertiary">
          <Activity className="h-3.5 w-3.5" />
          <span>
            {healthCounts.active || 0} active
            {healthCounts.stale ? `, ${healthCounts.stale} stale` : ""}
            {healthCounts.error ? `, ${healthCounts.error} error` : ""}
          </span>
        </div>
        <Link
          href="/discover"
          aria-current={currentPath === "/discover" ? "page" : undefined}
          className={cn(
            "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
            "hover:bg-bg-tertiary",
            currentPath === "/discover"
              ? "bg-accent-subtle text-accent"
              : "text-text-secondary"
          )}
        >
          <Compass className="h-4 w-4" />
          <span>Discover</span>
        </Link>
        <Link
          href="/analytics"
          aria-current={currentPath === "/analytics" ? "page" : undefined}
          className={cn(
            "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
            "hover:bg-bg-tertiary",
            currentPath === "/analytics"
              ? "bg-accent-subtle text-accent"
              : "text-text-secondary"
          )}
        >
          <BarChart3 className="h-4 w-4" />
          <span>Analytics</span>
        </Link>
      </nav>
    </>
  );

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed top-0 left-0 z-50 flex h-full w-[260px] flex-col bg-bg-secondary border-r border-border-default",
          "transition-transform duration-200 ease-in-out",
          "md:relative md:z-0 md:translate-x-0",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
        aria-label="Sidebar navigation"
      >
        {/* Mobile close button */}
        <div className="flex items-center justify-between px-4 py-3 md:hidden">
          <span className="text-sm font-semibold text-text-primary">
            Frontpage
          </span>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-text-secondary hover:bg-bg-tertiary hover:text-text-primary transition-colors"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {sidebarContent}
      </aside>
    </>
  );
}
