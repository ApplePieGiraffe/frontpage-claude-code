"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { X, Loader2, AlertCircle, Check, Rss } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { addFeed } from "@/actions/feeds";
import { createCategory } from "@/actions/categories";

interface AddFeedDialogProps {
  open: boolean;
  onClose: () => void;
  categories: Array<{ id: string; name: string }>;
}

interface FeedPreview {
  title: string;
  description: string | null;
  itemCount: number;
  siteUrl: string | null;
  finalUrl: string;
}

type DialogState = "idle" | "validating" | "preview" | "adding" | "success" | "error";

export function AddFeedDialog({
  open,
  onClose,
  categories,
}: AddFeedDialogProps) {
  const [url, setUrl] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [state, setState] = useState<DialogState>("idle");
  const [preview, setPreview] = useState<FeedPreview | null>(null);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  // Focus input on open
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  // Escape key handler
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, onClose]);

  // Click outside handler
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (
        dialogRef.current &&
        !dialogRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open, onClose]);

  const resetDialog = useCallback(() => {
    setUrl("");
    setSelectedCategoryId("");
    setNewCategoryName("");
    setShowNewCategory(false);
    setState("idle");
    setPreview(null);
    setError("");
  }, []);

  const handleClose = () => {
    resetDialog();
    onClose();
  };

  const isValidUrl = (value: string): boolean => {
    try {
      const parsed = new URL(value);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  };

  const handleValidate = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      setError("Please enter a feed URL.");
      setState("error");
      return;
    }

    if (!isValidUrl(trimmedUrl)) {
      setError("Please enter a valid URL (starting with http:// or https://).");
      setState("error");
      return;
    }

    setState("validating");
    setError("");
    setPreview(null);

    try {
      const response = await fetch("/api/feeds/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmedUrl }),
      });

      const data = await response.json();

      if (data.valid) {
        setPreview({
          title: data.title,
          description: data.description,
          itemCount: data.itemCount,
          siteUrl: data.siteUrl,
          finalUrl: data.finalUrl,
        });
        setState("preview");
      } else {
        setError(data.error || "Could not validate this feed.");
        setState("error");
      }
    } catch {
      setError("Failed to validate feed. Please check the URL and try again.");
      setState("error");
    }
  };

  const handleAdd = async () => {
    if (!preview) return;

    setState("adding");
    setError("");

    try {
      let categoryId = selectedCategoryId || undefined;

      // Create new category if needed
      if (showNewCategory && newCategoryName.trim()) {
        const newCat = await createCategory(newCategoryName.trim());
        categoryId = newCat.id;
      }

      await addFeed(preview.finalUrl, categoryId);
      setState("success");

      // Auto-close after brief success feedback
      setTimeout(() => {
        handleClose();
      }, 1200);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to add feed. Please try again."
      );
      setState("error");
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Add new feed"
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" aria-hidden="true" />

      {/* Dialog */}
      <div
        ref={dialogRef}
        className="relative w-full max-w-md rounded-xl border border-border-default bg-surface shadow-lg"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
          <h2 className="text-base font-semibold text-text-primary">
            Add Feed
          </h2>
          <button
            onClick={handleClose}
            className="rounded-md p-1 text-text-tertiary hover:bg-bg-tertiary hover:text-text-secondary transition-colors"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4 space-y-4">
          {/* URL input */}
          <form onSubmit={handleValidate}>
            <label
              htmlFor="feed-url"
              className="block text-sm font-medium text-text-primary mb-1.5"
            >
              Feed URL
            </label>
            <div className="flex gap-2">
              <input
                ref={inputRef}
                id="feed-url"
                type="url"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  if (state === "error") {
                    setState("idle");
                    setError("");
                  }
                }}
                placeholder="https://example.com/feed.xml"
                disabled={state === "validating" || state === "adding" || state === "success"}
                className={cn(
                  "flex-1 rounded-lg border bg-bg-secondary px-3 py-2 text-sm",
                  "text-text-primary placeholder:text-text-tertiary",
                  "focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent",
                  "disabled:opacity-50 disabled:cursor-not-allowed",
                  "transition-colors",
                  error ? "border-error" : "border-border-default"
                )}
              />
              {state !== "preview" && state !== "success" && (
                <button
                  type="submit"
                  disabled={state === "validating" || !url.trim()}
                  className={cn(
                    "shrink-0 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white",
                    "hover:bg-accent-hover transition-colors",
                    "disabled:opacity-50 disabled:cursor-not-allowed"
                  )}
                >
                  {state === "validating" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Validate"
                  )}
                </button>
              )}
            </div>
          </form>

          {/* Error message */}
          {error && (
            <div className="flex items-start gap-2 rounded-lg bg-error/10 px-3 py-2.5 text-sm text-error">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Feed preview */}
          {state === "preview" && preview && (
            <div className="rounded-lg border border-border-default bg-bg-secondary p-4 space-y-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-subtle">
                  <Rss className="h-5 w-5 text-accent" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-medium text-text-primary truncate">
                    {preview.title}
                  </h3>
                  {preview.description && (
                    <p className="mt-0.5 text-xs text-text-secondary line-clamp-2">
                      {preview.description}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-text-tertiary">
                    {preview.itemCount} items available
                  </p>
                </div>
              </div>

              {/* Category selection */}
              <div>
                <label
                  htmlFor="feed-category"
                  className="block text-sm font-medium text-text-primary mb-1.5"
                >
                  Category{" "}
                  <span className="font-normal text-text-tertiary">
                    (optional)
                  </span>
                </label>
                {!showNewCategory ? (
                  <div className="flex gap-2">
                    <select
                      id="feed-category"
                      value={selectedCategoryId}
                      onChange={(e) => setSelectedCategoryId(e.target.value)}
                      className={cn(
                        "flex-1 rounded-lg border border-border-default bg-bg-primary px-3 py-2 text-sm",
                        "text-text-primary",
                        "focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
                      )}
                    >
                      <option value="">No category</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        setShowNewCategory(true);
                        setSelectedCategoryId("");
                      }}
                      className="shrink-0 rounded-lg border border-border-default bg-bg-primary px-3 py-2 text-sm text-text-secondary hover:bg-bg-tertiary transition-colors"
                    >
                      New
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="Category name"
                      className={cn(
                        "flex-1 rounded-lg border border-border-default bg-bg-primary px-3 py-2 text-sm",
                        "text-text-primary placeholder:text-text-tertiary",
                        "focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
                      )}
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setShowNewCategory(false);
                        setNewCategoryName("");
                      }}
                      className="shrink-0 rounded-lg border border-border-default bg-bg-primary px-3 py-2 text-sm text-text-secondary hover:bg-bg-tertiary transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Success state */}
          {state === "success" && (
            <div className="flex items-center gap-2 rounded-lg bg-success/10 px-3 py-2.5 text-sm text-success">
              <Check className="h-4 w-4 shrink-0" />
              <span>Feed added successfully!</span>
            </div>
          )}
        </div>

        {/* Footer */}
        {state === "preview" && (
          <div className="flex justify-end gap-2 border-t border-border-subtle px-5 py-4">
            <button
              onClick={() => {
                setState("idle");
                setPreview(null);
                setUrl("");
              }}
              className="rounded-lg border border-border-default bg-bg-primary px-4 py-2 text-sm font-medium text-text-secondary hover:bg-bg-tertiary transition-colors"
            >
              Back
            </button>
            <button
              onClick={handleAdd}
              disabled={false}
              className={cn(
                "rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white",
                "hover:bg-accent-hover transition-colors",
                "disabled:opacity-50 disabled:cursor-not-allowed"
              )}
            >
              Add Feed
            </button>
          </div>
        )}

        {state === "adding" && (
          <div className="flex justify-end gap-2 border-t border-border-subtle px-5 py-4">
            <button
              disabled
              className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white opacity-50 cursor-not-allowed"
            >
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Adding...
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
