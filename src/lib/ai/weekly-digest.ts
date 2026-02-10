import { generateText } from "ai";
import { anthropic } from "@ai-sdk/anthropic";
import { createServiceClient } from "@/lib/supabase/server";

interface DigestCategory {
  name: string;
  summary: string;
  itemCount: number;
}

interface DigestResult {
  categories: DigestCategory[];
  topItems: Array<{
    id: string;
    title: string;
    feedTitle: string;
    publishedAt: string | null;
  }>;
  generatedAt: string;
}

export async function generateWeeklyHighlights(
  userId: string | null,
  guestSessionId: string | null
): Promise<DigestResult> {
  const supabase = await createServiceClient();

  const ownerCol = userId ? "user_id" : "guest_session_id";
  const ownerId = userId || guestSessionId;

  // Get recent items grouped by category
  const { data: items } = await supabase
    .from("feed_items")
    .select(
      "id, title, description, published_at, feed:feeds!inner(title, category:categories(name))"
    )
    .eq(`feed.${ownerCol}`, ownerId)
    .gte(
      "published_at",
      new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
    )
    .order("published_at", { ascending: false })
    .limit(100);

  if (!items || items.length === 0) {
    return { categories: [], topItems: [], generatedAt: new Date().toISOString() };
  }

  // Group by category
  const categoryGroups = new Map<
    string,
    Array<{ title: string; description: string | null }>
  >();

  for (const item of items) {
    const feed = item.feed as unknown as {
      title: string;
      category: { name: string } | null;
    };
    const catName = feed?.category?.name || "Uncategorized";
    if (!categoryGroups.has(catName)) {
      categoryGroups.set(catName, []);
    }
    categoryGroups.get(catName)!.push({
      title: item.title,
      description: item.description,
    });
  }

  // Generate AI summaries per category
  const categories: DigestCategory[] = [];

  for (const [name, catItems] of categoryGroups) {
    const itemTitles = catItems
      .slice(0, 15)
      .map((i) => i.title)
      .join("; ");

    try {
      const { text } = await generateText({
        model: anthropic("claude-haiku-4-5-20251001"),
        prompt: `Summarize the key themes from these ${name} articles in 2 sentences: ${itemTitles}`,
        maxOutputTokens: 100,
      });

      categories.push({ name, summary: text, itemCount: catItems.length });
    } catch {
      categories.push({
        name,
        summary: `${catItems.length} articles published this week.`,
        itemCount: catItems.length,
      });
    }
  }

  // Top 5 items by recency
  const topItems = items.slice(0, 5).map((item) => {
    const feed = item.feed as unknown as { title: string };
    return {
      id: item.id,
      title: item.title,
      feedTitle: feed?.title || "Unknown",
      publishedAt: item.published_at,
    };
  });

  return {
    categories,
    topItems,
    generatedAt: new Date().toISOString(),
  };
}
