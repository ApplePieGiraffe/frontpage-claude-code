import { NextResponse } from "next/server";
import { getSession } from "@/lib/supabase/auth-helpers";
import { createServiceClient } from "@/lib/supabase/server";
import { generateOpml } from "@/lib/feeds/opml";

export async function GET() {
  try {
    const { user, guestSessionId } = await getSession();
    const supabase = await createServiceClient();

    let feedsQuery = supabase
      .from("feeds")
      .select("title, custom_title, feed_url, site_url, category:categories(name)");

    if (user) {
      feedsQuery = feedsQuery.eq("user_id", user.id);
    } else if (guestSessionId) {
      feedsQuery = feedsQuery.eq("guest_session_id", guestSessionId);
    } else {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: feeds, error } = await feedsQuery;
    if (error) throw error;

    const opmlFeeds = (feeds || []).map((f) => ({
      title: f.custom_title || f.title,
      feedUrl: f.feed_url,
      siteUrl: f.site_url || "",
      category:
        (f.category as unknown as { name: string })?.name || "Uncategorized",
    }));

    const opml = generateOpml(opmlFeeds);

    return new NextResponse(opml, {
      headers: {
        "Content-Type": "application/xml",
        "Content-Disposition": 'attachment; filename="frontpage-feeds.opml"',
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Export failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
