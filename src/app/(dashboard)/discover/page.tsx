import { getFeeds, getCategories } from "@/lib/supabase/queries";
import { DiscoverContent } from "@/components/discover/DiscoverContent";
import sampleFeeds from "@/../data/sample-feeds.json";

export default async function DiscoverPage() {
  const [feeds, categories] = await Promise.all([getFeeds(), getCategories()]);

  const existingUrls = new Set(
    feeds.map((f) => f.feed_url.toLowerCase().replace(/\/+$/, ""))
  );

  return (
    <DiscoverContent
      sampleFeeds={sampleFeeds}
      existingUrls={Array.from(existingUrls)}
      categories={categories.map((c) => ({ id: c.id, name: c.name }))}
      hasFeeds={feeds.length > 0}
    />
  );
}
