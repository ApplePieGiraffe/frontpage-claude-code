"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/supabase/auth-helpers";
import { fetchFeed } from "@/lib/feeds/fetcher";
import { parseFeed } from "@/lib/feeds/parser";

export async function addFeed(url: string, categoryId?: string) {
  const { user, guestSessionId } = await getSession();
  if (!user && !guestSessionId) throw new Error("Unauthorized");

  // Validate and fetch
  const result = await fetchFeed(url);
  const parsed = parseFeed(result.body, result.url);

  const supabase = await createServiceClient();

  // Determine favicon URL
  let faviconUrl: string | null = null;
  if (parsed.siteUrl) {
    try {
      const siteOrigin = new URL(parsed.siteUrl).origin;
      faviconUrl = `${siteOrigin}/favicon.ico`;
    } catch {
      // ignore
    }
  }

  // Insert feed
  const { data: feed, error: feedError } = await supabase
    .from("feeds")
    .insert({
      user_id: user?.id || null,
      guest_session_id: guestSessionId || null,
      category_id: categoryId || null,
      feed_url: result.url,
      site_url: parsed.siteUrl || null,
      title: parsed.title,
      description: parsed.description || null,
      favicon_url: faviconUrl,
      health_status: "active",
      last_fetched_at: new Date().toISOString(),
      last_successful_fetch_at: new Date().toISOString(),
      etag: result.etag,
      last_modified: result.lastModified,
    })
    .select()
    .single();

  if (feedError) throw feedError;

  // Insert initial items
  if (parsed.items.length > 0) {
    const items = parsed.items.map((item) => ({
      feed_id: feed.id,
      guid: item.guid,
      title: item.title,
      description: item.description || null,
      content: item.content || null,
      author: item.author || null,
      url: item.url || null,
      image_url: item.imageUrl || null,
      published_at: item.publishedAt || null,
    }));

    await supabase
      .from("feed_items")
      .upsert(items, { onConflict: "feed_id,guid", ignoreDuplicates: true });
  }

  revalidatePath("/feed");
  revalidatePath("/category");
  return feed;
}

export async function removeFeed(feedId: string) {
  const { user, guestSessionId } = await getSession();
  if (!user && !guestSessionId) throw new Error("Unauthorized");

  const supabase = await createServiceClient();

  let query = supabase.from("feeds").delete().eq("id", feedId);
  if (user) {
    query = query.eq("user_id", user.id);
  } else if (guestSessionId) {
    query = query.eq("guest_session_id", guestSessionId);
  }

  const { error } = await query;
  if (error) throw error;

  revalidatePath("/feed");
  revalidatePath("/category");
}

export async function editFeed(
  feedId: string,
  updates: { customTitle?: string; categoryId?: string }
) {
  const { user, guestSessionId } = await getSession();
  if (!user && !guestSessionId) throw new Error("Unauthorized");

  const supabase = await createServiceClient();

  const updateData: Record<string, unknown> = {};
  if (updates.customTitle !== undefined)
    updateData.custom_title = updates.customTitle;
  if (updates.categoryId !== undefined)
    updateData.category_id = updates.categoryId || null;

  let query = supabase.from("feeds").update(updateData).eq("id", feedId);
  if (user) {
    query = query.eq("user_id", user.id);
  } else if (guestSessionId) {
    query = query.eq("guest_session_id", guestSessionId);
  }

  const { error } = await query;
  if (error) throw error;

  revalidatePath("/feed");
  revalidatePath("/category");
}

export async function importFeeds(
  feeds: Array<{
    title: string;
    feedUrl: string;
    siteUrl: string;
    category: string;
  }>
) {
  const { user, guestSessionId } = await getSession();
  if (!user && !guestSessionId) throw new Error("Unauthorized");

  const supabase = await createServiceClient();
  const ownerFilter = user
    ? { user_id: user.id }
    : { guest_session_id: guestSessionId };

  // Get or create categories
  const categoryMap = new Map<string, string>();
  const uniqueCategories = [...new Set(feeds.map((f) => f.category))];

  for (const categoryName of uniqueCategories) {
    const { data: existing } = await supabase
      .from("categories")
      .select("id")
      .match({ ...ownerFilter, name: categoryName })
      .single();

    if (existing) {
      categoryMap.set(categoryName, existing.id);
    } else {
      const { data: created } = await supabase
        .from("categories")
        .insert({
          ...ownerFilter,
          name: categoryName,
          sort_order: categoryMap.size,
        })
        .select("id")
        .single();

      if (created) categoryMap.set(categoryName, created.id);
    }
  }

  // Check existing feed URLs
  const { data: existingFeeds } = await supabase
    .from("feeds")
    .select("feed_url")
    .match(ownerFilter);

  const existingUrls = new Set(
    (existingFeeds || []).map((f) =>
      f.feed_url.toLowerCase().replace(/\/+$/, "")
    )
  );

  const results = { added: 0, skipped: 0, failed: 0, errors: [] as string[] };

  for (const feed of feeds) {
    const normalizedUrl = feed.feedUrl.toLowerCase().replace(/\/+$/, "");
    if (existingUrls.has(normalizedUrl)) {
      results.skipped++;
      continue;
    }

    try {
      await addFeed(feed.feedUrl, categoryMap.get(feed.category));
      results.added++;
      existingUrls.add(normalizedUrl);
    } catch (error) {
      results.failed++;
      results.errors.push(
        `${feed.title}: ${error instanceof Error ? error.message : "Failed"}`
      );
    }
  }

  revalidatePath("/feed");
  revalidatePath("/category");
  return results;
}
