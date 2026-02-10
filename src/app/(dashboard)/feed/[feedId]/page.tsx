import { getFeedItems, getFeeds } from "@/lib/supabase/queries";
import FeedItemList from "@/components/feed/FeedItemList";
import { notFound } from "next/navigation";

interface Props {
  params: Promise<{ feedId: string }>;
}

export default async function SingleFeedPage({ params }: Props) {
  const { feedId } = await params;
  const feeds = await getFeeds();
  const feed = feeds.find((f) => f.id === feedId);

  if (!feed) notFound();

  const { items, total } = await getFeedItems({ feedId, limit: 20 });

  return (
    <div>
      <div className="mb-6">
        <div className="flex items-center gap-3">
          {feed.favicon_url && (
            <img
              src={feed.favicon_url}
              alt=""
              width={20}
              height={20}
              className="rounded"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          )}
          <h1 className="text-xl font-semibold text-text-primary">
            {feed.custom_title || feed.title}
          </h1>
        </div>
        {feed.description && (
          <p className="mt-1 text-sm text-text-secondary">{feed.description}</p>
        )}
        <div className="mt-2 flex items-center gap-4 text-xs text-text-tertiary">
          <span>{total} items</span>
          <span>{feed.unread_count} unread</span>
          {feed.last_successful_fetch_at && (
            <span>
              Last updated:{" "}
              {new Date(feed.last_successful_fetch_at).toLocaleDateString()}
            </span>
          )}
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              feed.health_status === "active"
                ? "bg-success"
                : feed.health_status === "stale"
                  ? "bg-warning"
                  : "bg-error"
            }`}
            aria-label={`Feed status: ${feed.health_status}`}
          />
        </div>
      </div>
      <FeedItemList
        initialItems={items}
        totalCount={total}
        feedId={feedId}
        layout="list"
      />
    </div>
  );
}
