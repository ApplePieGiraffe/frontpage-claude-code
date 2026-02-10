"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  ChevronLeft,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils/cn";
import { useReadState, useBookmarkState } from "@/hooks/useReadState";
import { SummarizeButton } from "./SummarizeButton";
import type { FeedItemWithMeta } from "@/lib/supabase/types";

interface ReaderViewProps {
  item: FeedItemWithMeta;
  prevItemId: string | null;
  nextItemId: string | null;
}

export function ReaderView({ item, prevItemId, nextItemId }: ReaderViewProps) {
  const { markRead } = useReadState(item.is_read, item.id);
  const { isBookmarked, toggleBookmark } = useBookmarkState(
    item.is_bookmarked,
    item.id
  );

  useEffect(() => {
    markRead();
  }, [item.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const feedTitle = item.feed.custom_title || item.feed.title;
  const publishedDate = item.published_at
    ? formatDistanceToNow(new Date(item.published_at), { addSuffix: true })
    : null;

  return (
    <article className="mx-auto max-w-content">
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/feed"
          className="flex items-center gap-1 text-sm text-text-secondary hover:text-text-primary"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to feed
        </Link>
        <div className="flex items-center gap-2">
          <SummarizeButton
            feedItemId={item.id}
            existingSummary={item.ai_summary}
          />
          <button
            onClick={toggleBookmark}
            className={cn(
              "rounded-md p-2 transition-colors",
              isBookmarked
                ? "text-accent hover:text-accent-hover"
                : "text-text-tertiary hover:text-text-primary"
            )}
            aria-label={isBookmarked ? "Remove bookmark" : "Add bookmark"}
          >
            {isBookmarked ? (
              <BookmarkCheck className="h-5 w-5" />
            ) : (
              <Bookmark className="h-5 w-5" />
            )}
          </button>
          {item.url && (
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md p-2 text-text-tertiary transition-colors hover:text-text-primary"
              aria-label="Open original article"
            >
              <ExternalLink className="h-5 w-5" />
            </a>
          )}
        </div>
      </div>

      <header className="mb-8">
        <h1 className="mb-4 text-2xl font-bold leading-tight text-text-primary md:text-3xl">
          {item.title}
        </h1>
        <div className="flex flex-wrap items-center gap-3 text-sm text-text-secondary">
          {item.feed.favicon_url && (
            <img
              src={item.feed.favicon_url}
              alt=""
              width={16}
              height={16}
              className="rounded"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          )}
          <span className="font-medium">{feedTitle}</span>
          {item.author && (
            <>
              <span className="text-text-tertiary">·</span>
              <span>{item.author}</span>
            </>
          )}
          {publishedDate && (
            <>
              <span className="text-text-tertiary">·</span>
              <time dateTime={item.published_at || undefined}>
                {publishedDate}
              </time>
            </>
          )}
        </div>

        {item.ai_summary && (
          <div className="mt-4 rounded-lg border border-accent/20 bg-accent-subtle p-4">
            <p className="text-sm leading-relaxed text-text-secondary">
              {item.ai_summary}
            </p>
            {item.ai_tags && item.ai_tags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {item.ai_tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-accent/10 px-2 py-0.5 text-xs text-accent"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </header>

      {item.content ? (
        <div
          className="prose prose-neutral max-w-none font-serif leading-relaxed text-text-primary
            [&_a]:text-accent [&_a]:no-underline hover:[&_a]:underline
            [&_img]:rounded-lg [&_img]:shadow-sm
            [&_pre]:rounded-lg [&_pre]:bg-bg-tertiary [&_pre]:p-4
            [&_code]:rounded [&_code]:bg-bg-tertiary [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-sm
            [&_blockquote]:border-l-4 [&_blockquote]:border-accent/30 [&_blockquote]:pl-4 [&_blockquote]:italic
            [&_h2]:mt-8 [&_h2]:mb-4 [&_h2]:text-xl [&_h2]:font-semibold
            [&_h3]:mt-6 [&_h3]:mb-3 [&_h3]:text-lg [&_h3]:font-semibold
            [&_p]:mb-4 [&_p]:leading-[1.55]
            [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-6
            [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6
            [&_li]:mb-1"
          dangerouslySetInnerHTML={{ __html: item.content }}
        />
      ) : item.description ? (
        <div
          className="font-serif text-base leading-relaxed text-text-primary"
          dangerouslySetInnerHTML={{ __html: item.description }}
        />
      ) : (
        <div className="py-12 text-center">
          <p className="text-text-tertiary">
            No content available for this article.
          </p>
          {item.url && (
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-accent hover:text-accent-hover"
            >
              Read on source site
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </div>
      )}

      <nav className="mt-12 flex items-center justify-between border-t border-border-default pt-6">
        {prevItemId ? (
          <Link
            href={`/reader/${prevItemId}`}
            className="flex items-center gap-2 text-sm text-text-secondary hover:text-accent"
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </Link>
        ) : (
          <div />
        )}
        {nextItemId ? (
          <Link
            href={`/reader/${nextItemId}`}
            className="flex items-center gap-2 text-sm text-text-secondary hover:text-accent"
          >
            Next
            <ArrowRight className="h-4 w-4" />
          </Link>
        ) : (
          <div />
        )}
      </nav>
    </article>
  );
}
