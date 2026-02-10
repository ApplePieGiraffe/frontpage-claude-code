import { getBookmarkedItems } from "@/lib/supabase/queries";
import FeedItemList from "@/components/feed/FeedItemList";
import { Bookmark } from "lucide-react";

export default async function SavedPage() {
  const { items, total } = await getBookmarkedItems({ limit: 20 });

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bookmark className="h-5 w-5 text-text-secondary" />
          <h1 className="text-xl font-semibold text-text-primary">Saved</h1>
        </div>
        <span className="text-sm text-text-tertiary">
          {total} {total === 1 ? "bookmark" : "bookmarks"}
        </span>
      </div>
      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Bookmark className="mb-4 h-12 w-12 text-text-tertiary" />
          <h2 className="mb-2 text-lg font-medium text-text-primary">
            No bookmarks yet
          </h2>
          <p className="max-w-sm text-sm text-text-secondary">
            Save articles you want to read later by clicking the bookmark icon
            on any item.
          </p>
        </div>
      ) : (
        <FeedItemList
          initialItems={items}
          totalCount={total}
          layout="list"
        />
      )}
    </div>
  );
}
