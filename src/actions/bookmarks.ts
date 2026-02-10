"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/supabase/auth-helpers";

export async function toggleBookmark(feedItemId: string) {
  const { user, guestSessionId } = await getSession();
  if (!user && !guestSessionId) throw new Error("Unauthorized");

  const supabase = await createServiceClient();
  const ownerFilter = user
    ? { user_id: user.id }
    : { guest_session_id: guestSessionId };

  // Check if already bookmarked
  const { data: existing } = await supabase
    .from("bookmarks")
    .select("id")
    .match({ ...ownerFilter, feed_item_id: feedItemId })
    .single();

  if (existing) {
    // Remove bookmark
    await supabase.from("bookmarks").delete().eq("id", existing.id);
  } else {
    // Add bookmark
    await supabase.from("bookmarks").insert({
      ...ownerFilter,
      feed_item_id: feedItemId,
    });

    // Record event
    await supabase.from("reading_events").insert({
      user_id: user?.id || null,
      guest_session_id: guestSessionId || null,
      feed_item_id: feedItemId,
      event_type: "bookmark",
    });
  }

  revalidatePath("/feed");
  revalidatePath("/saved");
  return !existing;
}

export async function removeBookmark(feedItemId: string) {
  const { user, guestSessionId } = await getSession();
  if (!user && !guestSessionId) throw new Error("Unauthorized");

  const supabase = await createServiceClient();

  let query = supabase
    .from("bookmarks")
    .delete()
    .eq("feed_item_id", feedItemId);

  if (user) {
    query = query.eq("user_id", user.id);
  } else if (guestSessionId) {
    query = query.eq("guest_session_id", guestSessionId);
  }

  await query;

  revalidatePath("/feed");
  revalidatePath("/saved");
}
