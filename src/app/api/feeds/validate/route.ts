import { NextRequest, NextResponse } from "next/server";
import { fetchFeed } from "@/lib/feeds/fetcher";
import { parseFeed } from "@/lib/feeds/parser";

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();

    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    try {
      new URL(url);
    } catch {
      return NextResponse.json({ error: "Invalid URL format" }, { status: 400 });
    }

    const result = await fetchFeed(url);
    const feed = parseFeed(result.body, result.url);

    return NextResponse.json({
      valid: true,
      title: feed.title,
      description: feed.description,
      siteUrl: feed.siteUrl,
      itemCount: feed.items.length,
      finalUrl: result.url,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Invalid feed";
    return NextResponse.json({ valid: false, error: message }, { status: 200 });
  }
}
