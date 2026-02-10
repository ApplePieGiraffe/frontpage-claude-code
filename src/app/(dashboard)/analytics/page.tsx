import { getSession } from "@/lib/supabase/auth-helpers";
import { createServiceClient } from "@/lib/supabase/server";
import { AnalyticsContent } from "@/components/analytics/AnalyticsContent";

export default async function AnalyticsPage() {
  const { user, guestSessionId } = await getSession();
  const supabase = await createServiceClient();

  const ownerCol = user ? "user_id" : "guest_session_id";
  const ownerId = user?.id || guestSessionId;

  // Get reading events for the last 30 days
  const thirtyDaysAgo = new Date(
    Date.now() - 30 * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data: events } = await supabase
    .from("reading_events")
    .select("event_type, event_date, category_id, categories(name)")
    .eq(ownerCol, ownerId)
    .gte("created_at", thirtyDaysAgo)
    .order("event_date", { ascending: true });

  // Get reading streak
  const { data: allEvents } = await supabase
    .from("reading_events")
    .select("event_date")
    .eq(ownerCol, ownerId)
    .eq("event_type", "read")
    .order("event_date", { ascending: false });

  // Calculate streak
  let streak = 0;
  if (allEvents && allEvents.length > 0) {
    const uniqueDates = [
      ...new Set(allEvents.map((e) => e.event_date)),
    ].sort((a, b) => b.localeCompare(a));

    const today = new Date().toISOString().split("T")[0];
    const yesterday = new Date(Date.now() - 86400000)
      .toISOString()
      .split("T")[0];

    if (uniqueDates[0] === today || uniqueDates[0] === yesterday) {
      streak = 1;
      for (let i = 1; i < uniqueDates.length; i++) {
        const current = new Date(uniqueDates[i]);
        const prev = new Date(uniqueDates[i - 1]);
        const diff =
          (prev.getTime() - current.getTime()) / (1000 * 60 * 60 * 24);
        if (diff <= 1) {
          streak++;
        } else {
          break;
        }
      }
    }
  }

  // Process daily counts
  const dailyCounts = new Map<string, { read: number; bookmark: number }>();
  for (const event of events || []) {
    const date = event.event_date;
    if (!dailyCounts.has(date)) {
      dailyCounts.set(date, { read: 0, bookmark: 0 });
    }
    const counts = dailyCounts.get(date)!;
    if (event.event_type === "read") counts.read++;
    if (event.event_type === "bookmark") counts.bookmark++;
  }

  const chartData = Array.from(dailyCounts.entries())
    .map(([date, counts]) => ({
      date,
      read: counts.read,
      bookmark: counts.bookmark,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  // Category breakdown
  const categoryCounts = new Map<string, number>();
  for (const event of events || []) {
    if (event.event_type === "read") {
      const catName =
        (event.categories as unknown as { name: string })?.name ||
        "Uncategorized";
      categoryCounts.set(catName, (categoryCounts.get(catName) || 0) + 1);
    }
  }

  const categoryData = Array.from(categoryCounts.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  // Activity heatmap data (last 52 weeks)
  const yearAgo = new Date(
    Date.now() - 365 * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data: yearEvents } = await supabase
    .from("reading_events")
    .select("event_date")
    .eq(ownerCol, ownerId)
    .eq("event_type", "read")
    .gte("event_date", yearAgo.split("T")[0]);

  const heatmapData = new Map<string, number>();
  for (const event of yearEvents || []) {
    heatmapData.set(
      event.event_date,
      (heatmapData.get(event.event_date) || 0) + 1
    );
  }

  const totalRead = (events || []).filter(
    (e) => e.event_type === "read"
  ).length;

  return (
    <AnalyticsContent
      chartData={chartData}
      categoryData={categoryData}
      heatmapData={Object.fromEntries(heatmapData)}
      streak={streak}
      totalRead={totalRead}
    />
  );
}
