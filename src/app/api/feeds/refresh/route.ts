import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/supabase/auth-helpers";
import { fetchFeed } from "@/lib/feeds/fetcher";
import { parseFeed } from "@/lib/feeds/parser";

export async function POST(request: NextRequest) {
  try {
    const { user, guestSessionId } = await getSession();
    const { feedId } = await request.json();

    const supabase = await createServiceClient();

    // Build query for feeds to refresh
    let query = supabase.from("feeds").select("*");
    if (feedId) {
      query = query.eq("id", feedId);
    }
    if (user) {
      query = query.eq("user_id", user.id);
    } else if (guestSessionId) {
      query = query.eq("guest_session_id", guestSessionId);
    } else {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: feeds, error: feedsError } = await query;
    if (feedsError) throw feedsError;
    if (!feeds || feeds.length === 0) {
      return NextResponse.json({ error: "No feeds found" }, { status: 404 });
    }

    const results = await Promise.allSettled(
      feeds.map(async (feed) => {
        try {
          const result = await fetchFeed(
            feed.feed_url,
            feed.etag || undefined,
            feed.last_modified || undefined
          );

          if (result.notModified) {
            await supabase
              .from("feeds")
              .update({
                last_fetched_at: new Date().toISOString(),
                health_status: "active",
                error_count: 0,
              })
              .eq("id", feed.id);
            return { feedId: feed.id, newItems: 0, notModified: true };
          }

          const parsed = parseFeed(result.body, result.url);

          // Upsert items (dedup by guid)
          let newItemCount = 0;
          for (const item of parsed.items) {
            const { error: insertError } = await supabase
              .from("feed_items")
              .upsert(
                {
                  feed_id: feed.id,
                  guid: item.guid,
                  title: item.title,
                  description: item.description,
                  content: item.content,
                  author: item.author,
                  url: item.url,
                  image_url: item.imageUrl,
                  published_at: item.publishedAt,
                },
                { onConflict: "feed_id,guid", ignoreDuplicates: false }
              );
            if (!insertError) newItemCount++;
          }

          // Update feed metadata
          await supabase
            .from("feeds")
            .update({
              last_fetched_at: new Date().toISOString(),
              last_successful_fetch_at: new Date().toISOString(),
              etag: result.etag,
              last_modified: result.lastModified,
              health_status: "active",
              error_count: 0,
              last_error: null,
            })
            .eq("id", feed.id);

          return { feedId: feed.id, newItems: newItemCount };
        } catch (error) {
          const errorMsg =
            error instanceof Error ? error.message : "Fetch failed";
          const newErrorCount = (feed.error_count || 0) + 1;

          await supabase
            .from("feeds")
            .update({
              last_fetched_at: new Date().toISOString(),
              health_status: newErrorCount >= 3 ? "error" : "active",
              error_count: newErrorCount,
              last_error: errorMsg,
            })
            .eq("id", feed.id);

          return { feedId: feed.id, error: errorMsg };
        }
      })
    );

    return NextResponse.json({
      results: results.map((r) =>
        r.status === "fulfilled" ? r.value : { error: "Unknown error" }
      ),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Refresh failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
