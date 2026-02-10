import { NextRequest, NextResponse } from "next/server";
import { parseOpml } from "@/lib/feeds/opml";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { error: "OPML file is required" },
        { status: 400 }
      );
    }

    const xml = await file.text();
    const result = parseOpml(xml);

    // Check for duplicates within the file
    const seenUrls = new Map<string, number>();
    const feedsWithStatus = result.feeds.map((feed, index) => {
      const normalizedUrl = feed.feedUrl.toLowerCase().replace(/\/+$/, "");
      const isDuplicate = seenUrls.has(normalizedUrl);
      if (!isDuplicate) {
        seenUrls.set(normalizedUrl, index);
      }
      return { ...feed, isDuplicate, index };
    });

    return NextResponse.json({
      feeds: feedsWithStatus,
      errors: result.errors,
      totalFound: result.feeds.length,
      uniqueCount: seenUrls.size,
      duplicateCount: feedsWithStatus.filter((f) => f.isDuplicate).length,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to parse OPML";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
