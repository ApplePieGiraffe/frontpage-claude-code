import { NextRequest, NextResponse } from "next/server";
import { fetchFeed } from "@/lib/feeds/fetcher";
import { parseFeed } from "@/lib/feeds/parser";

export async function POST(request: NextRequest) {
  try {
    const { url, etag, lastModified } = await request.json();

    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    const result = await fetchFeed(url, etag, lastModified);

    if (result.notModified) {
      return NextResponse.json({ notModified: true });
    }

    const feed = parseFeed(result.body, result.url);

    return NextResponse.json({
      feed,
      etag: result.etag,
      lastModified: result.lastModified,
      finalUrl: result.url,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch feed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
