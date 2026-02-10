import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/supabase/auth-helpers";

export async function GET(request: NextRequest) {
  try {
    const { user, guestSessionId } = await getSession();
    if (!user && !guestSessionId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get("q");
    const feedId = searchParams.get("feedId");
    const categoryId = searchParams.get("categoryId");
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");
    const limit = parseInt(searchParams.get("limit") || "20", 10);
    const offset = parseInt(searchParams.get("offset") || "0", 10);

    if (!query || query.trim().length === 0) {
      return NextResponse.json({ items: [], total: 0 });
    }

    const supabase = await createServiceClient();

    // Use trigram similarity search
    const ownerCol = user ? "user_id" : "guest_session_id";
    const ownerId = user ? user.id : guestSessionId;

    let rpcQuery = `
      SELECT fi.*, f.title as feed_title, f.custom_title as feed_custom_title,
             f.site_url as feed_site_url, f.favicon_url as feed_favicon_url, f.id as feed_id_ref,
             similarity(fi.title, '${query.replace(/'/g, "''")}') as title_sim,
             similarity(COALESCE(fi.description, ''), '${query.replace(/'/g, "''")}') as desc_sim
      FROM feed_items fi
      JOIN feeds f ON fi.feed_id = f.id
      WHERE f.${ownerCol} = '${ownerId}'
        AND (
          fi.title % '${query.replace(/'/g, "''")}'
          OR fi.description % '${query.replace(/'/g, "''")}'
          OR fi.title ILIKE '%${query.replace(/'/g, "''").replace(/%/g, "\\%")}%'
          OR fi.description ILIKE '%${query.replace(/'/g, "''").replace(/%/g, "\\%")}%'
        )
    `;

    if (feedId) {
      rpcQuery += ` AND f.id = '${feedId}'`;
    }
    if (categoryId) {
      rpcQuery += ` AND f.category_id = '${categoryId}'`;
    }
    if (dateFrom) {
      rpcQuery += ` AND fi.published_at >= '${dateFrom}'`;
    }
    if (dateTo) {
      rpcQuery += ` AND fi.published_at <= '${dateTo}'`;
    }

    rpcQuery += ` ORDER BY GREATEST(title_sim, desc_sim) DESC, fi.published_at DESC NULLS LAST`;
    rpcQuery += ` LIMIT ${limit} OFFSET ${offset}`;

    const { data: items, error } = await supabase.rpc("exec_sql", {
      sql: rpcQuery,
    });

    // Fallback to simple ILIKE search if the RPC doesn't exist
    if (error) {
      let fallbackQuery = supabase
        .from("feed_items")
        .select(
          "*, feed:feeds!inner(id, title, custom_title, site_url, favicon_url)"
        )
        .or(`title.ilike.%${query}%,description.ilike.%${query}%`)
        .order("published_at", { ascending: false, nullsFirst: false })
        .range(offset, offset + limit - 1);

      if (user) {
        fallbackQuery = fallbackQuery.eq("feed.user_id", user.id);
      } else if (guestSessionId) {
        fallbackQuery = fallbackQuery.eq(
          "feed.guest_session_id",
          guestSessionId
        );
      }

      if (feedId) {
        fallbackQuery = fallbackQuery.eq("feed_id", feedId);
      }
      if (categoryId) {
        fallbackQuery = fallbackQuery.eq("feed.category_id", categoryId);
      }
      if (dateFrom) {
        fallbackQuery = fallbackQuery.gte("published_at", dateFrom);
      }
      if (dateTo) {
        fallbackQuery = fallbackQuery.lte("published_at", dateTo);
      }

      const { data: fallbackItems, error: fallbackError } =
        await fallbackQuery;

      if (fallbackError) throw fallbackError;

      // Check read/bookmark state
      const itemIds = (fallbackItems || []).map((i) => i.id);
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
      const bookmarkSet = new Set(
        (bookmarks || []).map((b) => b.feed_item_id)
      );

      const enriched = (fallbackItems || []).map((item) => ({
        ...item,
        is_read: readSet.has(item.id),
        is_bookmarked: bookmarkSet.has(item.id),
      }));

      return NextResponse.json({ items: enriched, total: enriched.length });
    }

    return NextResponse.json({ items: items || [], total: (items || []).length });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Search failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
