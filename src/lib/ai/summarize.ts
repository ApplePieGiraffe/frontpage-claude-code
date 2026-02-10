import { generateText } from "ai";
import { anthropic } from "@ai-sdk/anthropic";

export async function summarizeArticle(
  content: string,
  title: string
): Promise<{ summary: string; tags: string[] }> {
  // Strip HTML for summarization
  const textContent = content
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 4000);

  const { text } = await generateText({
    model: anthropic("claude-haiku-4-5-20251001"),
    prompt: `Summarize this article in exactly 2 sentences. Then provide 3-5 topic tags.

Title: ${title}

Content: ${textContent}

Respond in this exact JSON format:
{"summary": "Two sentence summary here.", "tags": ["tag1", "tag2", "tag3"]}`,
    maxOutputTokens: 200,
  });

  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        summary: parsed.summary || "Summary unavailable.",
        tags: Array.isArray(parsed.tags) ? parsed.tags.slice(0, 5) : [],
      };
    }
  } catch {
    // Fallback
  }

  return { summary: text.slice(0, 200), tags: [] };
}
