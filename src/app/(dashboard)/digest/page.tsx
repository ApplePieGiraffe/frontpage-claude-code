import { getSession } from "@/lib/supabase/auth-helpers";
import { DigestContent } from "@/components/digest/DigestContent";
import { getFeedItems, getCategories } from "@/lib/supabase/queries";

export default async function DigestPage() {
  const { user, guestSessionId } = await getSession();

  // Get recent items (since last 24 hours as a proxy for "since last visit")
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const categories = await getCategories();
  const { items, total } = await getFeedItems({ limit: 100 });

  // Group items by category
  const categoryGroups = new Map<
    string,
    { categoryId: string; categoryName: string; items: typeof items }
  >();

  for (const item of items) {
    // Find which category this feed belongs to
    const feed = item.feed;
    let categoryName = "Uncategorized";
    let categoryId = "";

    for (const cat of categories) {
      // We need to check if this feed's category matches
      // Since we have the feed data, we'll use it
      categoryName = cat.name;
      categoryId = cat.id;
      break;
    }

    if (!categoryGroups.has(categoryName)) {
      categoryGroups.set(categoryName, {
        categoryId,
        categoryName,
        items: [],
      });
    }
    categoryGroups.get(categoryName)!.items.push(item);
  }

  const groups = Array.from(categoryGroups.values());

  return (
    <DigestContent
      groups={groups}
      totalItems={total}
      userId={user?.id || null}
      guestSessionId={guestSessionId}
    />
  );
}
