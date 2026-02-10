"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Compass,
  Plus,
  Upload,
  Link as LinkIcon,
  Check,
  Loader2,
  Rss,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { addFeed, importFeeds } from "@/actions/feeds";
import { createCategory } from "@/actions/categories";

interface SampleFeedData {
  categories: Array<{
    name: string;
    feeds: Array<{
      title: string;
      feedUrl: string;
      siteUrl: string;
      description: string;
    }>;
  }>;
}

interface DiscoverContentProps {
  sampleFeeds: SampleFeedData;
  existingUrls: string[];
  categories: Array<{ id: string; name: string }>;
  hasFeeds: boolean;
}

export function DiscoverContent({
  sampleFeeds,
  existingUrls,
  categories,
  hasFeeds,
}: DiscoverContentProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [addedUrls, setAddedUrls] = useState<Set<string>>(new Set());
  const [addingUrl, setAddingUrl] = useState<string | null>(null);
  const [feedUrl, setFeedUrl] = useState("");
  const [error, setError] = useState("");

  const existingSet = new Set(existingUrls);

  const handleAddFeed = (url: string, categoryName: string) => {
    setAddingUrl(url);
    setError("");
    startTransition(async () => {
      try {
        // Find or create category
        let categoryId = categories.find((c) => c.name === categoryName)?.id;
        if (!categoryId) {
          const cat = await createCategory(categoryName);
          categoryId = cat.id;
        }

        await addFeed(url, categoryId);
        setAddedUrls((prev) => new Set([...prev, url.toLowerCase().replace(/\/+$/, "")]));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to add feed");
      } finally {
        setAddingUrl(null);
      }
    });
  };

  const handleAddCategory = (category: SampleFeedData["categories"][0]) => {
    startTransition(async () => {
      try {
        const feeds = category.feeds
          .filter(
            (f) =>
              !existingSet.has(f.feedUrl.toLowerCase().replace(/\/+$/, "")) &&
              !addedUrls.has(f.feedUrl.toLowerCase().replace(/\/+$/, ""))
          )
          .map((f) => ({
            title: f.title,
            feedUrl: f.feedUrl,
            siteUrl: f.siteUrl,
            category: category.name,
          }));

        if (feeds.length > 0) {
          await importFeeds(feeds);
          const newUrls = new Set(addedUrls);
          feeds.forEach((f) =>
            newUrls.add(f.feedUrl.toLowerCase().replace(/\/+$/, ""))
          );
          setAddedUrls(newUrls);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to add feeds");
      }
    });
  };

  const handleAddUrl = () => {
    if (!feedUrl.trim()) return;
    setError("");
    startTransition(async () => {
      try {
        await addFeed(feedUrl.trim());
        setFeedUrl("");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Invalid feed URL");
      }
    });
  };

  const isAdded = (url: string) => {
    const normalized = url.toLowerCase().replace(/\/+$/, "");
    return existingSet.has(normalized) || addedUrls.has(normalized);
  };

  return (
    <div>
      <div className="mb-8">
        <div className="flex items-center gap-2">
          <Compass className="h-5 w-5 text-accent" />
          <h1 className="text-xl font-semibold text-text-primary">
            Discover Feeds
          </h1>
        </div>
        <p className="mt-1 text-sm text-text-secondary">
          Find interesting content sources to add to your reading list.
        </p>
      </div>

      {!hasFeeds && (
        <div className="mb-8 rounded-xl border border-border-default bg-surface p-8 text-center">
          <Rss className="mx-auto mb-4 h-12 w-12 text-accent" />
          <h2 className="mb-2 text-lg font-semibold text-text-primary">
            Welcome to Frontpage
          </h2>
          <p className="mb-6 text-sm text-text-secondary">
            Get started by adding feeds. Choose from our curated suggestions,
            import an OPML file, or add a feed URL directly.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href="#suggestions"
              className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
            >
              Browse Suggestions
            </a>
            <label className="cursor-pointer rounded-lg border border-border-default px-4 py-2 text-sm font-medium text-text-primary hover:bg-bg-secondary">
              <Upload className="mr-1 inline h-4 w-4" />
              Import OPML
              <input
                type="file"
                accept=".opml,.xml"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const formData = new FormData();
                  formData.append("file", file);
                  const res = await fetch("/api/opml/import", {
                    method: "POST",
                    body: formData,
                  });
                  const data = await res.json();
                  if (data.feeds) {
                    const validFeeds = data.feeds
                      .filter((f: { isDuplicate: boolean }) => !f.isDuplicate)
                      .map((f: { title: string; feedUrl: string; siteUrl: string; category: string }) => ({
                        title: f.title,
                        feedUrl: f.feedUrl,
                        siteUrl: f.siteUrl,
                        category: f.category,
                      }));
                    await importFeeds(validFeeds);
                    router.refresh();
                  }
                }}
              />
            </label>
          </div>
        </div>
      )}

      {/* Add feed by URL */}
      <div className="mb-8">
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-text-tertiary">
          Add by URL
        </h2>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <LinkIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-tertiary" />
            <input
              type="url"
              placeholder="https://example.com/feed.xml"
              value={feedUrl}
              onChange={(e) => setFeedUrl(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddUrl()}
              className="w-full rounded-lg border border-border-default bg-surface py-2 pl-9 pr-3 text-sm text-text-primary placeholder:text-text-tertiary focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>
          <button
            onClick={handleAddUrl}
            disabled={isPending || !feedUrl.trim()}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              "Add"
            )}
          </button>
        </div>
        {error && (
          <p className="mt-2 text-sm text-error" role="alert">
            {error}
          </p>
        )}
      </div>

      {/* Curated starter packs */}
      <div id="suggestions">
        <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-text-tertiary">
          Curated Collections
        </h2>
        <div className="space-y-6">
          {sampleFeeds.categories.map((category) => {
            const allAdded = category.feeds.every((f) => isAdded(f.feedUrl));

            return (
              <div
                key={category.name}
                className="rounded-xl border border-border-default bg-surface p-5"
              >
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-base font-semibold text-text-primary">
                    {category.name}
                  </h3>
                  <button
                    onClick={() => handleAddCategory(category)}
                    disabled={isPending || allAdded}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                      allAdded
                        ? "bg-success/10 text-success"
                        : "bg-accent/10 text-accent hover:bg-accent/20"
                    )}
                  >
                    {allAdded ? (
                      <>
                        <Check className="mr-1 inline h-3 w-3" /> All added
                      </>
                    ) : (
                      <>
                        <Plus className="mr-1 inline h-3 w-3" /> Add all
                      </>
                    )}
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {category.feeds.map((feed) => {
                    const added = isAdded(feed.feedUrl);
                    const isLoading = addingUrl === feed.feedUrl;

                    return (
                      <div
                        key={feed.feedUrl}
                        className="flex items-start gap-3 rounded-lg border border-border-subtle p-3"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-text-primary truncate">
                            {feed.title}
                          </p>
                          <p className="mt-0.5 text-xs text-text-secondary line-clamp-2">
                            {feed.description}
                          </p>
                        </div>
                        <button
                          onClick={() =>
                            handleAddFeed(feed.feedUrl, category.name)
                          }
                          disabled={added || isLoading || isPending}
                          className={cn(
                            "shrink-0 rounded-md p-1.5 transition-colors",
                            added
                              ? "text-success"
                              : "text-text-tertiary hover:bg-bg-secondary hover:text-accent"
                          )}
                          aria-label={
                            added ? `${feed.title} already added` : `Add ${feed.title}`
                          }
                        >
                          {isLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : added ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            <Plus className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
