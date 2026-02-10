"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Search as SearchIcon, X } from "lucide-react";
import FeedItemCard from "@/components/feed/FeedItemCard";
import FeedItemSkeleton from "@/components/feed/FeedItemSkeleton";
import type { FeedItemWithMeta } from "@/lib/supabase/types";

export default function SearchPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialQuery = searchParams.get("q") || "";

  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<FeedItemWithMeta[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const performSearch = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([]);
      setSearched(false);
      return;
    }

    setLoading(true);
    setSearched(true);

    try {
      const res = await fetch(
        `/api/search?q=${encodeURIComponent(q.trim())}&limit=50`
      );
      const data = await res.json();
      setResults(data.items || []);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialQuery) {
      performSearch(initialQuery);
    }
  }, [initialQuery, performSearch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (query !== initialQuery) {
        router.replace(`/search${query ? `?q=${encodeURIComponent(query)}` : ""}`);
        performSearch(query);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, initialQuery, router, performSearch]);

  // Keyboard shortcut: / to focus search
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "/" && !e.ctrlKey && !e.metaKey) {
        const active = document.activeElement;
        if (
          active?.tagName !== "INPUT" &&
          active?.tagName !== "TEXTAREA"
        ) {
          e.preventDefault();
          document.getElementById("search-input")?.focus();
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const highlightMatch = (text: string) => {
    if (!query.trim()) return text;
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
    return text.replace(regex, "<mark class='bg-accent-subtle text-accent font-medium'>$1</mark>");
  };

  return (
    <div>
      <div className="mb-6">
        <div className="relative">
          <SearchIcon className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-text-tertiary" />
          <input
            id="search-input"
            type="search"
            placeholder="Search articles... (press / to focus)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-lg border border-border-default bg-surface py-3 pl-10 pr-10 text-text-primary placeholder:text-text-tertiary focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            autoFocus
          />
          {query && (
            <button
              onClick={() => {
                setQuery("");
                setResults([]);
                setSearched(false);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-tertiary hover:text-text-primary"
              aria-label="Clear search"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      {loading && (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <FeedItemSkeleton key={i} layout="list" />
          ))}
        </div>
      )}

      {!loading && searched && results.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <SearchIcon className="mb-4 h-12 w-12 text-text-tertiary" />
          <h2 className="mb-2 text-lg font-medium text-text-primary">
            No results found
          </h2>
          <p className="max-w-sm text-sm text-text-secondary">
            Try different keywords or check the spelling of your search terms.
          </p>
        </div>
      )}

      {!loading && results.length > 0 && (
        <div>
          <p className="mb-4 text-sm text-text-tertiary">
            {results.length} {results.length === 1 ? "result" : "results"}
          </p>
          <div className="space-y-1">
            {results.map((item) => (
              <div key={item.id}>
                <FeedItemCard
                  item={{
                    ...item,
                    title: highlightMatch(item.title),
                    description: item.description
                      ? highlightMatch(item.description)
                      : null,
                  }}
                  layout="list"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {!loading && !searched && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <SearchIcon className="mb-4 h-12 w-12 text-text-tertiary" />
          <h2 className="mb-2 text-lg font-medium text-text-primary">
            Search your feeds
          </h2>
          <p className="max-w-sm text-sm text-text-secondary">
            Find articles across all your subscriptions by title or content.
          </p>
        </div>
      )}
    </div>
  );
}
