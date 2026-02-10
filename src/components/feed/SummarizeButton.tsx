"use client";

import { useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface SummarizeButtonProps {
  feedItemId: string;
  existingSummary?: string | null;
}

export function SummarizeButton({
  feedItemId,
  existingSummary,
}: SummarizeButtonProps) {
  const [summary, setSummary] = useState<string | null>(existingSummary ?? null);
  const [tags, setTags] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSummarize = async () => {
    if (summary) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedItemId }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to summarize");
      }

      const data = await response.json();
      setSummary(data.summary);
      setTags(data.tags || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Summarization failed");
    } finally {
      setIsLoading(false);
    }
  };

  // If we already have a summary, show it inline
  if (summary) {
    return (
      <div className="rounded-lg border border-accent-subtle bg-accent-subtle p-3">
        <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-accent">
          <Sparkles className="h-3.5 w-3.5" />
          <span>AI Summary</span>
        </div>
        <p className="text-sm leading-relaxed text-text-primary">{summary}</p>
        {tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex rounded-full bg-surface px-2 py-0.5 text-xs text-accent"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <button
        onClick={handleSummarize}
        disabled={isLoading}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md border border-border-subtle",
          "bg-surface px-3 py-1.5 text-sm text-text-secondary",
          "transition-colors duration-150",
          "hover:border-accent hover:text-accent hover:bg-accent-subtle",
          "disabled:cursor-not-allowed disabled:opacity-60"
        )}
      >
        {isLoading ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Summarizing...</span>
          </>
        ) : (
          <>
            <Sparkles className="h-3.5 w-3.5" />
            <span>Summarize</span>
          </>
        )}
      </button>

      {error && (
        <p className="mt-2 text-sm text-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default SummarizeButton;
