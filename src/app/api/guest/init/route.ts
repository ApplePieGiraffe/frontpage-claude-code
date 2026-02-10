import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { fetchFeed } from "@/lib/feeds/fetcher";
import { parseFeed } from "@/lib/feeds/parser";
import sampleFeeds from "@/../data/sample-feeds.json";

export async function POST() {
  try {
    const supabase = await createServiceClient();

    // Create guest session
    const { data: session, error: sessionError } = await supabase
      .from("guest_sessions")
      .insert({})
      .select()
      .single();

    if (sessionError) throw sessionError;

    // Create categories
    const categoryMap = new Map<string, string>();

    for (let i = 0; i < sampleFeeds.categories.length; i++) {
      const cat = sampleFeeds.categories[i];
      const { data: category } = await supabase
        .from("categories")
        .insert({
          guest_session_id: session.id,
          name: cat.name,
          sort_order: i,
        })
        .select()
        .single();

      if (category) categoryMap.set(cat.name, category.id);
    }

    // Add feeds in parallel (error-tolerant)
    const feedPromises = sampleFeeds.categories.flatMap((cat) =>
      cat.feeds.map(async (feed) => {
        try {
          const result = await fetchFeed(feed.feedUrl);
          const parsed = parseFeed(result.body, result.url);

          let faviconUrl: string | null = null;
          if (feed.siteUrl) {
            try {
              faviconUrl = `${new URL(feed.siteUrl).origin}/favicon.ico`;
            } catch {
              // ignore
            }
          }

          const { data: insertedFeed } = await supabase
            .from("feeds")
            .insert({
              guest_session_id: session.id,
              category_id: categoryMap.get(cat.name) || null,
              feed_url: result.url,
              site_url: feed.siteUrl || parsed.siteUrl || null,
              title: parsed.title || feed.title,
              description: parsed.description || feed.description || null,
              favicon_url: faviconUrl,
              health_status: "active",
              last_fetched_at: new Date().toISOString(),
              last_successful_fetch_at: new Date().toISOString(),
              etag: result.etag,
              last_modified: result.lastModified,
            })
            .select()
            .single();

          if (insertedFeed && parsed.items.length > 0) {
            const items = parsed.items.slice(0, 30).map((item) => ({
              feed_id: insertedFeed.id,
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
              .upsert(items, {
                onConflict: "feed_id,guid",
                ignoreDuplicates: true,
              });
          }

          return { title: feed.title, success: true };
        } catch (error) {
          // Log but don't fail — error-tolerant
          console.error(`Failed to fetch ${feed.title}:`, error);

          // Still insert the feed with error status
          await supabase.from("feeds").insert({
            guest_session_id: session.id,
            category_id: categoryMap.get(cat.name) || null,
            feed_url: feed.feedUrl,
            site_url: feed.siteUrl || null,
            title: feed.title,
            description: feed.description || null,
            health_status: "error",
            error_count: 1,
            last_error:
              error instanceof Error ? error.message : "Initial fetch failed",
            last_fetched_at: new Date().toISOString(),
          });

          return { title: feed.title, success: false };
        }
      })
    );

    await Promise.allSettled(feedPromises);

    // Set cookie and redirect
    const response = NextResponse.redirect(
      new URL("/feed", process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
      302
    );

    response.cookies.set("guest_session_id", session.id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24, // 24 hours
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Guest init error:", error);
    return NextResponse.json(
      { error: "Failed to initialize guest session" },
      { status: 500 }
    );
  }
}
