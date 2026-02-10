import { getFeedItems, getCategories } from "@/lib/supabase/queries";
import FeedItemList from "@/components/feed/FeedItemList";
import { notFound } from "next/navigation";

interface Props {
  params: Promise<{ categoryId: string }>;
}

export default async function CategoryPage({ params }: Props) {
  const { categoryId } = await params;
  const categories = await getCategories();
  const category = categories.find((c) => c.id === categoryId);

  if (!category) notFound();

  const { items, total } = await getFeedItems({ categoryId, limit: 20 });

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-text-primary">
          {category.name}
        </h1>
        <div className="mt-1 flex items-center gap-4 text-sm text-text-tertiary">
          <span>
            {category.feed_count} {category.feed_count === 1 ? "feed" : "feeds"}
          </span>
          <span>{category.unread_count} unread</span>
        </div>
      </div>
      <FeedItemList
        initialItems={items}
        totalCount={total}
        categoryId={categoryId}
        layout="list"
      />
    </div>
  );
}
