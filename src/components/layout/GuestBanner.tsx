"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const DISMISS_KEY = "frontpage-guest-banner-dismissed";

export function GuestBanner() {
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem(DISMISS_KEY);
    if (stored !== "true") {
      setDismissed(false);
    }
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    localStorage.setItem(DISMISS_KEY, "true");
  };

  if (dismissed) return null;

  return (
    <div
      className="relative flex items-center justify-center gap-2 border-b border-border-default bg-accent-subtle px-4 py-2.5 text-sm"
      role="status"
    >
      <p className="text-text-secondary">
        You&apos;re browsing as a guest.{" "}
        <Link
          href="/signup"
          className="font-medium text-accent hover:text-accent-hover underline underline-offset-2 transition-colors"
        >
          Sign up
        </Link>{" "}
        to save your feeds and reading progress.
      </p>
      <button
        onClick={handleDismiss}
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-text-tertiary hover:bg-bg-tertiary hover:text-text-secondary transition-colors"
        aria-label="Dismiss guest banner"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
