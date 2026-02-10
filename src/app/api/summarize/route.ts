import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/supabase/auth-helpers";
import { summarizeArticle } from "@/lib/ai/summarize";

export async function POST(request: NextRequest) {
  try {
    const { user, guestSessionId } = await getSession();
    if (!user && !guestSessionId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { feedItemId } = await request.json();
    if (!feedItemId) {
      return NextResponse.json(
        { error: "feedItemId is required" },
        { status: 400 }
      );
    }

    const supabase = await createServiceClient();

    // Get the feed item
    const { data: item, error } = await supabase
      .from("feed_items")
      .select("id, title, content, description, ai_summary, ai_tags")
      .eq("id", feedItemId)
      .single();

    if (error || !item) {
      return NextResponse.json(
        { error: "Feed item not found" },
        { status: 404 }
      );
    }

    // Return cached if available
    if (item.ai_summary) {
      return NextResponse.json({
        summary: item.ai_summary,
        tags: item.ai_tags || [],
        cached: true,
      });
    }

    const content = item.content || item.description || "";
    if (!content) {
      return NextResponse.json(
        { error: "No content to summarize" },
        { status: 400 }
      );
    }

    const result = await summarizeArticle(content, item.title);

    // Cache the result
    await supabase
      .from("feed_items")
      .update({
        ai_summary: result.summary,
        ai_tags: result.tags,
      })
      .eq("id", feedItemId);

    return NextResponse.json({
      summary: result.summary,
      tags: result.tags,
      cached: false,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Summarization failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
