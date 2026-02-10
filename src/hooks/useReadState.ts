"use client";

import { useOptimistic, useTransition } from "react";
import { markAsRead, markAsUnread } from "@/actions/reading";
import { toggleBookmark } from "@/actions/bookmarks";

export function useReadState(initialRead: boolean, itemId: string) {
  const [optimisticRead, setOptimisticRead] = useOptimistic(initialRead);
  const [isPending, startTransition] = useTransition();

  const toggleRead = () => {
    startTransition(async () => {
      setOptimisticRead(!optimisticRead);
      if (optimisticRead) {
        await markAsUnread(itemId);
      } else {
        await markAsRead(itemId);
      }
    });
  };

  const markRead = () => {
    if (!optimisticRead) {
      startTransition(async () => {
        setOptimisticRead(true);
        await markAsRead(itemId);
      });
    }
  };

  return { isRead: optimisticRead, toggleRead, markRead, isPending };
}

export function useBookmarkState(initialBookmarked: boolean, itemId: string) {
  const [optimisticBookmarked, setOptimisticBookmarked] =
    useOptimistic(initialBookmarked);
  const [isPending, startTransition] = useTransition();

  const toggle = () => {
    startTransition(async () => {
      setOptimisticBookmarked(!optimisticBookmarked);
      await toggleBookmark(itemId);
    });
  };

  return {
    isBookmarked: optimisticBookmarked,
    toggleBookmark: toggle,
    isPending,
  };
}
