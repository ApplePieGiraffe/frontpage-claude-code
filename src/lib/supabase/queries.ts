import { createServiceClient } from "./server";
import { getSession } from "./auth-helpers";
import type {
  CategoryWithCounts,
  FeedWithCounts,
  FeedItemWithMeta,
} from "./types";

export async function getCategories(): Promise<CategoryWithCounts[]> {
  const { user, guestSessionId } = await getSession();
  const supabase = await createServiceClient();

  const ownerCol = user ? "user_id" : "guest_session_id";
  const ownerId = user?.id || guestSessionId;
  if (!ownerId) return [];

  const { data: categories } = await supabase
    .from("categories")
    .select("*")
    .eq(ownerCol, ownerId)
    .order("sort_order");

  if (!categories) return [];

  // Get feed counts and unread counts per category
  const result: CategoryWithCounts[] = [];

  for (const cat of categories) {
    const { count: feedCount } = await supabase
      .from("feeds")
      .select("*", { count: "exact", head: true })
      .eq("category_id", cat.id);

    // Get total items in this category
    const { data: feedIds } = await supabase
      .from("feeds")
      .select("id")
      .eq("category_id", cat.id);

    let unreadCount = 0;
    if (feedIds && feedIds.length > 0) {
      const ids = feedIds.map((f) => f.id);
      const { count: totalItems } = await supabase
        .from("feed_items")
        .select("*", { count: "exact", head: true })
        .in("feed_id", ids);

      const { count: readItems } = await supabase
        .from("read_states")
        .select("*", { count: "exact", head: true })
        .eq(ownerCol, ownerId)
        .in(
          "feed_item_id",
          (
            await supabase.from("feed_items").select("id").in("feed_id", ids)
          ).data?.map((i) => i.id) || []
        );

      unreadCount = (totalItems || 0) - (readItems || 0);
    }

    result.push({
      ...cat,
      feed_count: feedCount || 0,
      unread_count: Math.max(0, unreadCount),
    });
  }

  return result;
}

export async function getFeeds(): Promise<FeedWithCounts[]> {
  const { user, guestSessionId } = await getSession();
  const supabase = await createServiceClient();

  const ownerCol = user ? "user_id" : "guest_session_id";
  const ownerId = user?.id || guestSessionId;
  if (!ownerId) return [];

  const { data: feeds } = await supabase
    .from("feeds")
    .select("*")
    .eq(ownerCol, ownerId)
    .order("title");

  if (!feeds) return [];

  const result: FeedWithCounts[] = [];

  for (const feed of feeds) {
    const { count: itemCount } = await supabase
      .from("feed_items")
      .select("*", { count: "exact", head: true })
      .eq("feed_id", feed.id);

    const { data: allItemIds } = await supabase
      .from("feed_items")
      .select("id")
      .eq("feed_id", feed.id);

    const ids = (allItemIds || []).map((i) => i.id);
    let readCount = 0;
    if (ids.length > 0) {
      const { count } = await supabase
        .from("read_states")
        .select("*", { count: "exact", head: true })
        .eq(ownerCol, ownerId)
        .in("feed_item_id", ids);
      readCount = count || 0;
    }

    result.push({
      ...feed,
      item_count: itemCount || 0,
      unread_count: Math.max(0, (itemCount || 0) - readCount),
    });
  }

  return result;
}

export async function getFeedItems(options: {
  feedId?: string;
  categoryId?: string;
  limit?: number;
  offset?: number;
  unreadOnly?: boolean;
}): Promise<{ items: FeedItemWithMeta[]; total: number }> {
  const { user, guestSessionId } = await getSession();
  const supabase = await createServiceClient();

  const ownerCol = user ? "user_id" : "guest_session_id";
  const ownerId = user?.id || guestSessionId;
  if (!ownerId) return { items: [], total: 0 };

  const limit = options.limit || 20;
  const offset = options.offset || 0;

  let query = supabase
    .from("feed_items")
    .select(
      "*, feed:feeds!inner(id, title, custom_title, site_url, favicon_url)",
      { count: "exact" }
    )
    .eq(`feed.${ownerCol}`, ownerId)
    .order("published_at", { ascending: false, nullsFirst: false })
    .range(offset, offset + limit - 1);

  if (options.feedId) {
    query = query.eq("feed_id", options.feedId);
  }

  if (options.categoryId) {
    query = query.eq("feed.category_id", options.categoryId);
  }

  const { data: items, count, error } = await query;

  if (error || !items) return { items: [], total: 0 };

  // Get read/bookmark states
  const itemIds = items.map((i) => i.id);
  const ownerFilter = user
    ? { user_id: user.id }
    : { guest_session_id: guestSessionId };

  const [{ data: readStates }, { data: bookmarks }] = await Promise.all([
    supabase
      .from("read_states")
      .select("feed_item_id")
      .in("feed_item_id", itemIds)
      .match(ownerFilter),
    supabase
      .from("bookmarks")
      .select("feed_item_id")
      .in("feed_item_id", itemIds)
      .match(ownerFilter),
  ]);

  const readSet = new Set((readStates || []).map((r) => r.feed_item_id));
  const bookmarkSet = new Set((bookmarks || []).map((b) => b.feed_item_id));

  const enriched: FeedItemWithMeta[] = items.map((item) => ({
    ...item,
    feed: item.feed as unknown as FeedItemWithMeta["feed"],
    is_read: readSet.has(item.id),
    is_bookmarked: bookmarkSet.has(item.id),
  }));

  if (options.unreadOnly) {
    const filtered = enriched.filter((i) => !i.is_read);
    return { items: filtered, total: filtered.length };
  }

  return { items: enriched, total: count || 0 };
}

export async function getFeedItem(
  itemId: string
): Promise<FeedItemWithMeta | null> {
  const { user, guestSessionId } = await getSession();
  const supabase = await createServiceClient();

  const ownerCol = user ? "user_id" : "guest_session_id";
  const ownerId = user?.id || guestSessionId;
  if (!ownerId) return null;

  const { data: item } = await supabase
    .from("feed_items")
    .select(
      "*, feed:feeds!inner(id, title, custom_title, site_url, favicon_url)"
    )
    .eq("id", itemId)
    .eq(`feed.${ownerCol}`, ownerId)
    .single();

  if (!item) return null;

  const ownerFilter = user
    ? { user_id: user.id }
    : { guest_session_id: guestSessionId };

  const [{ data: readState }, { data: bookmark }] = await Promise.all([
    supabase
      .from("read_states")
      .select("id")
      .match({ ...ownerFilter, feed_item_id: itemId })
      .single(),
    supabase
      .from("bookmarks")
      .select("id")
      .match({ ...ownerFilter, feed_item_id: itemId })
      .single(),
  ]);

  return {
    ...item,
    feed: item.feed as unknown as FeedItemWithMeta["feed"],
    is_read: !!readState,
    is_bookmarked: !!bookmark,
  };
}

export async function getBookmarkedItems(options: {
  limit?: number;
  offset?: number;
  sortBy?: "saved" | "published";
}): Promise<{ items: FeedItemWithMeta[]; total: number }> {
  const { user, guestSessionId } = await getSession();
  const supabase = await createServiceClient();

  const ownerCol = user ? "user_id" : "guest_session_id";
  const ownerId = user?.id || guestSessionId;
  if (!ownerId) return { items: [], total: 0 };

  const limit = options.limit || 20;
  const offset = options.offset || 0;

  // Get bookmarked item IDs
  const { data: bookmarks, count } = await supabase
    .from("bookmarks")
    .select("feed_item_id, created_at", { count: "exact" })
    .eq(ownerCol, ownerId)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (!bookmarks || bookmarks.length === 0) return { items: [], total: 0 };

  const itemIds = bookmarks.map((b) => b.feed_item_id);

  const { data: items } = await supabase
    .from("feed_items")
    .select(
      "*, feed:feeds!inner(id, title, custom_title, site_url, favicon_url)"
    )
    .in("id", itemIds);

  if (!items) return { items: [], total: 0 };

  // Get read states
  const ownerFilter = user
    ? { user_id: user.id }
    : { guest_session_id: guestSessionId };

  const { data: readStates } = await supabase
    .from("read_states")
    .select("feed_item_id")
    .in("feed_item_id", itemIds)
    .match(ownerFilter);

  const readSet = new Set((readStates || []).map((r) => r.feed_item_id));

  const enriched: FeedItemWithMeta[] = items.map((item) => ({
    ...item,
    feed: item.feed as unknown as FeedItemWithMeta["feed"],
    is_read: readSet.has(item.id),
    is_bookmarked: true,
  }));

  // Sort by bookmark date or published date
  if (options.sortBy === "published") {
    enriched.sort(
      (a, b) =>
        new Date(b.published_at || b.created_at).getTime() -
        new Date(a.published_at || a.created_at).getTime()
    );
  } else {
    // Sort by bookmark order (already ordered by created_at desc)
    const orderMap = new Map(itemIds.map((id, i) => [id, i]));
    enriched.sort((a, b) => (orderMap.get(a.id) || 0) - (orderMap.get(b.id) || 0));
  }

  return { items: enriched, total: count || 0 };
}

export async function getTotalUnreadCount(): Promise<number> {
  const { user, guestSessionId } = await getSession();
  const supabase = await createServiceClient();

  const ownerCol = user ? "user_id" : "guest_session_id";
  const ownerId = user?.id || guestSessionId;
  if (!ownerId) return 0;

  const { data: feedIds } = await supabase
    .from("feeds")
    .select("id")
    .eq(ownerCol, ownerId);

  if (!feedIds || feedIds.length === 0) return 0;

  const ids = feedIds.map((f) => f.id);

  const { count: totalItems } = await supabase
    .from("feed_items")
    .select("*", { count: "exact", head: true })
    .in("feed_id", ids);

  const { data: allItemIds } = await supabase
    .from("feed_items")
    .select("id")
    .in("feed_id", ids);

  if (!allItemIds || allItemIds.length === 0) return 0;

  const { count: readCount } = await supabase
    .from("read_states")
    .select("*", { count: "exact", head: true })
    .eq(ownerCol, ownerId)
    .in(
      "feed_item_id",
      allItemIds.map((i) => i.id)
    );

  return Math.max(0, (totalItems || 0) - (readCount || 0));
}
