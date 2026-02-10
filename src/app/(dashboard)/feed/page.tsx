import { getFeedItems } from "@/lib/supabase/queries";
import FeedItemList from "@/components/feed/FeedItemList";

export default async function AllItemsPage() {
  const { items, total } = await getFeedItems({ limit: 20 });

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-text-primary">All Items</h1>
        <span className="text-sm text-text-tertiary">
          {total} {total === 1 ? "item" : "items"}
        </span>
      </div>
      <FeedItemList
        initialItems={items}
        totalCount={total}
        layout="list"
      />
    </div>
  );
}
