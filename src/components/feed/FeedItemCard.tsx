"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import {
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { toggleBookmark } from "@/actions/bookmarks";
import { markAsRead } from "@/actions/reading";
import type { FeedItemWithMeta, LayoutPreference } from "@/lib/supabase/types";

interface FeedItemCardProps {
  item: FeedItemWithMeta;
  layout: LayoutPreference;
  onMarkRead?: (id: string) => void;
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function getExcerpt(item: FeedItemWithMeta, maxLength = 160): string {
  const text = item.description || item.content || "";
  const plain = stripHtml(text);
  if (plain.length <= maxLength) return plain;
  return plain.slice(0, maxLength).trimEnd() + "...";
}

function getSourceName(item: FeedItemWithMeta): string {
  return item.feed.custom_title || item.feed.title;
}

function getRelativeTime(dateStr: string | null): string {
  if (!dateStr) return "";
  try {
    return formatDistanceToNow(new Date(dateStr), { addSuffix: true });
  } catch {
    return "";
  }
}

export default function FeedItemCard({
  item,
  layout,
  onMarkRead,
}: FeedItemCardProps) {
  const [isBookmarked, setIsBookmarked] = useState(item.is_bookmarked);
  const [isRead, setIsRead] = useState(item.is_read);
  const [isPending, startTransition] = useTransition();

  const handleBookmarkToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    startTransition(async () => {
      const result = await toggleBookmark(item.id);
      setIsBookmarked(result);
    });
  };

  const handleItemClick = () => {
    if (!isRead) {
      setIsRead(true);
      onMarkRead?.(item.id);
      startTransition(async () => {
        await markAsRead(item.id);
      });
    }
  };

  const handleExternalLink = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (item.url) {
      window.open(item.url, "_blank", "noopener,noreferrer");
    }
    if (!isRead) {
      setIsRead(true);
      onMarkRead?.(item.id);
      startTransition(async () => {
        await markAsRead(item.id);
      });
    }
  };

  const relativeTime = getRelativeTime(item.published_at);
  const excerpt = getExcerpt(item);
  const sourceName = getSourceName(item);

  if (layout === "compact") {
    return <CompactRow
      item={item}
      isRead={isRead}
      isBookmarked={isBookmarked}
      isPending={isPending}
      relativeTime={relativeTime}
      sourceName={sourceName}
      onItemClick={handleItemClick}
      onBookmarkToggle={handleBookmarkToggle}
    />;
  }

  if (layout === "cards" || layout === "magazine") {
    return <CardView
      item={item}
      isRead={isRead}
      isBookmarked={isBookmarked}
      isPending={isPending}
      relativeTime={relativeTime}
      sourceName={sourceName}
      excerpt={excerpt}
      onItemClick={handleItemClick}
      onBookmarkToggle={handleBookmarkToggle}
      onExternalLink={handleExternalLink}
    />;
  }

  // Default: list layout
  return <ListRow
    item={item}
    isRead={isRead}
    isBookmarked={isBookmarked}
    isPending={isPending}
    relativeTime={relativeTime}
    sourceName={sourceName}
    excerpt={excerpt}
    onItemClick={handleItemClick}
    onBookmarkToggle={handleBookmarkToggle}
    onExternalLink={handleExternalLink}
  />;
}

/* ------------------------------------------------------------------ */
/* List Layout                                                        */
/* ------------------------------------------------------------------ */

interface LayoutProps {
  item: FeedItemWithMeta;
  isRead: boolean;
  isBookmarked: boolean;
  isPending: boolean;
  relativeTime: string;
  sourceName: string;
  excerpt?: string;
  onItemClick: () => void;
  onBookmarkToggle: (e: React.MouseEvent) => void;
  onExternalLink?: (e: React.MouseEvent) => void;
}

function ListRow({
  item,
  isRead,
  isBookmarked,
  isPending,
  relativeTime,
  sourceName,
  excerpt,
  onItemClick,
  onBookmarkToggle,
  onExternalLink,
}: LayoutProps) {
  return (
    <article
      aria-label={isRead ? `${item.title} (read)` : `${item.title} (unread)`}
      className={cn(
        "group relative flex gap-3 rounded-lg border border-border-subtle bg-surface p-4",
        "transition-colors duration-150 hover:bg-bg-secondary hover:border-border-default",
        isPending && "opacity-70"
      )}
    >
      {/* Unread indicator */}
      <div className="flex shrink-0 items-start pt-1.5">
        <span
          className={cn(
            "block h-2 w-2 rounded-full transition-opacity duration-150",
            isRead ? "opacity-0" : "bg-unread opacity-100"
          )}
          aria-hidden="true"
        />
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/reader/${item.id}`}
            onClick={onItemClick}
            className="min-w-0 flex-1"
          >
            <h3
              className={cn(
                "text-base leading-snug text-text-primary transition-colors duration-150",
                "group-hover:text-accent",
                isRead ? "font-normal" : "font-semibold"
              )}
            >
              {item.title}
            </h3>
          </Link>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-1">
            <button
              onClick={onBookmarkToggle}
              disabled={isPending}
              className={cn(
                "rounded-md p-1.5 transition-colors duration-150",
                isBookmarked
                  ? "text-accent hover:text-accent-hover"
                  : "text-text-tertiary hover:text-text-secondary"
              )}
              aria-label={isBookmarked ? "Remove bookmark" : "Add bookmark"}
            >
              {isBookmarked ? (
                <BookmarkCheck className="h-4 w-4" />
              ) : (
                <Bookmark className="h-4 w-4" />
              )}
            </button>
            {item.url && (
              <button
                onClick={onExternalLink}
                className="rounded-md p-1.5 text-text-tertiary transition-colors duration-150 hover:text-text-secondary"
                aria-label="Open original article"
              >
                <ExternalLink className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Source + Time */}
        <div className="mt-1 flex items-center gap-2 text-sm text-text-secondary">
          {item.feed.favicon_url && (
            <img
              src={item.feed.favicon_url}
              alt=""
              width={16}
              height={16}
              className="h-4 w-4 rounded-sm"
              loading="lazy"
            />
          )}
          <span className="truncate">{sourceName}</span>
          {relativeTime && (
            <>
              <span className="text-text-tertiary" aria-hidden="true">
                ·
              </span>
              <time
                dateTime={item.published_at || undefined}
                className="shrink-0 text-text-tertiary"
              >
                {relativeTime}
              </time>
            </>
          )}
        </div>

        {/* AI Summary or Excerpt */}
        {item.ai_summary ? (
          <div className="mt-2 flex items-start gap-1.5">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
            <p className="line-clamp-2 text-sm text-text-secondary">
              {item.ai_summary}
            </p>
          </div>
        ) : excerpt ? (
          <p className="mt-2 line-clamp-2 text-sm text-text-secondary">
            {excerpt}
          </p>
        ) : null}

        {/* AI Tags */}
        {item.ai_tags && item.ai_tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {item.ai_tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex rounded-full bg-accent-subtle px-2 py-0.5 text-xs text-accent"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Compact Layout                                                     */
/* ------------------------------------------------------------------ */

function CompactRow({
  item,
  isRead,
  isBookmarked,
  isPending,
  relativeTime,
  sourceName,
  onItemClick,
  onBookmarkToggle,
}: LayoutProps) {
  return (
    <article
      aria-label={isRead ? `${item.title} (read)` : `${item.title} (unread)`}
      className={cn(
        "group flex items-center gap-3 rounded-md border border-transparent px-3 py-2",
        "transition-colors duration-150 hover:bg-bg-secondary hover:border-border-subtle",
        isPending && "opacity-70"
      )}
    >
      {/* Unread indicator */}
      <span
        className={cn(
          "block h-1.5 w-1.5 shrink-0 rounded-full transition-opacity duration-150",
          isRead ? "opacity-0" : "bg-unread opacity-100"
        )}
        aria-hidden="true"
      />

      {/* Title */}
      <Link
        href={`/reader/${item.id}`}
        onClick={onItemClick}
        className="min-w-0 flex-1"
      >
        <h3
          className={cn(
            "truncate text-sm text-text-primary transition-colors duration-150",
            "group-hover:text-accent",
            isRead ? "font-normal" : "font-semibold"
          )}
        >
          {item.title}
        </h3>
      </Link>

      {/* Source */}
      <div className="hidden shrink-0 items-center gap-1.5 text-xs text-text-tertiary sm:flex">
        {item.feed.favicon_url && (
          <img
            src={item.feed.favicon_url}
            alt=""
            width={14}
            height={14}
            className="h-3.5 w-3.5 rounded-sm"
            loading="lazy"
          />
        )}
        <span className="max-w-[120px] truncate">{sourceName}</span>
      </div>

      {/* Time */}
      {relativeTime && (
        <time
          dateTime={item.published_at || undefined}
          className="shrink-0 text-xs text-text-tertiary"
        >
          {relativeTime}
        </time>
      )}

      {/* Bookmark */}
      <button
        onClick={onBookmarkToggle}
        disabled={isPending}
        className={cn(
          "shrink-0 rounded-md p-1 transition-colors duration-150",
          isBookmarked
            ? "text-accent hover:text-accent-hover"
            : "text-text-tertiary opacity-0 group-hover:opacity-100 hover:text-text-secondary"
        )}
        aria-label={isBookmarked ? "Remove bookmark" : "Add bookmark"}
      >
        {isBookmarked ? (
          <BookmarkCheck className="h-3.5 w-3.5" />
        ) : (
          <Bookmark className="h-3.5 w-3.5" />
        )}
      </button>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Card / Magazine Layout                                             */
/* ------------------------------------------------------------------ */

function CardView({
  item,
  isRead,
  isBookmarked,
  isPending,
  relativeTime,
  sourceName,
  excerpt,
  onItemClick,
  onBookmarkToggle,
  onExternalLink,
}: LayoutProps) {
  return (
    <article
      aria-label={isRead ? `${item.title} (read)` : `${item.title} (unread)`}
      className={cn(
        "group flex flex-col overflow-hidden rounded-lg border border-border-subtle bg-surface",
        "shadow-sm transition-all duration-200 hover:shadow-md hover:border-border-default",
        isPending && "opacity-70"
      )}
    >
      {/* Thumbnail */}
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-bg-tertiary">
        {item.image_url ? (
          <img
            src={item.image_url}
            alt=""
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-bg-secondary to-bg-tertiary">
            <span className="text-3xl text-text-tertiary opacity-30">
              {sourceName.charAt(0).toUpperCase()}
            </span>
          </div>
        )}

        {/* Unread badge */}
        {!isRead && (
          <span className="absolute left-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-unread shadow-sm" aria-hidden="true" />
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        <Link
          href={`/reader/${item.id}`}
          onClick={onItemClick}
          className="block"
        >
          <h3
            className={cn(
              "text-base leading-snug text-text-primary transition-colors duration-150",
              "group-hover:text-accent",
              isRead ? "font-normal" : "font-semibold"
            )}
          >
            {item.title}
          </h3>
        </Link>

        {/* Source + Time */}
        <div className="mt-2 flex items-center gap-2 text-sm text-text-secondary">
          {item.feed.favicon_url && (
            <img
              src={item.feed.favicon_url}
              alt=""
              width={16}
              height={16}
              className="h-4 w-4 rounded-sm"
              loading="lazy"
            />
          )}
          <span className="truncate">{sourceName}</span>
          {relativeTime && (
            <>
              <span className="text-text-tertiary" aria-hidden="true">
                ·
              </span>
              <time
                dateTime={item.published_at || undefined}
                className="shrink-0 text-text-tertiary"
              >
                {relativeTime}
              </time>
            </>
          )}
        </div>

        {/* AI Summary or Excerpt */}
        {item.ai_summary ? (
          <div className="mt-3 flex items-start gap-1.5">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
            <p className="line-clamp-2 text-sm text-text-secondary">
              {item.ai_summary}
            </p>
          </div>
        ) : excerpt ? (
          <p className="mt-3 line-clamp-2 text-sm text-text-secondary">
            {excerpt}
          </p>
        ) : null}

        {/* AI Tags */}
        {item.ai_tags && item.ai_tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {item.ai_tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex rounded-full bg-accent-subtle px-2 py-0.5 text-xs text-accent"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="mt-auto flex items-center justify-end gap-1 pt-3">
          <button
            onClick={onBookmarkToggle}
            disabled={isPending}
            className={cn(
              "rounded-md p-1.5 transition-colors duration-150",
              isBookmarked
                ? "text-accent hover:text-accent-hover"
                : "text-text-tertiary hover:text-text-secondary"
            )}
            aria-label={isBookmarked ? "Remove bookmark" : "Add bookmark"}
          >
            {isBookmarked ? (
              <BookmarkCheck className="h-4 w-4" />
            ) : (
              <Bookmark className="h-4 w-4" />
            )}
          </button>
          {item.url && (
            <button
              onClick={onExternalLink}
              className="rounded-md p-1.5 text-text-tertiary transition-colors duration-150 hover:text-text-secondary"
              aria-label="Open original article"
            >
              <ExternalLink className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
