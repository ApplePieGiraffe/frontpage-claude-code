"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/supabase/auth-helpers";

export async function markAsRead(feedItemId: string) {
  const { user, guestSessionId } = await getSession();
  if (!user && !guestSessionId) throw new Error("Unauthorized");

  const supabase = await createServiceClient();

  await supabase.from("read_states").upsert(
    {
      user_id: user?.id || null,
      guest_session_id: guestSessionId || null,
      feed_item_id: feedItemId,
    },
    {
      onConflict: user ? "user_id,feed_item_id" : "guest_session_id,feed_item_id",
      ignoreDuplicates: true,
    }
  );

  // Record reading event
  await supabase.from("reading_events").insert({
    user_id: user?.id || null,
    guest_session_id: guestSessionId || null,
    feed_item_id: feedItemId,
    event_type: "read",
  });

  revalidatePath("/feed");
}

export async function markAsUnread(feedItemId: string) {
  const { user, guestSessionId } = await getSession();
  if (!user && !guestSessionId) throw new Error("Unauthorized");

  const supabase = await createServiceClient();

  let query = supabase
    .from("read_states")
    .delete()
    .eq("feed_item_id", feedItemId);

  if (user) {
    query = query.eq("user_id", user.id);
  } else if (guestSessionId) {
    query = query.eq("guest_session_id", guestSessionId);
  }

  await query;
  revalidatePath("/feed");
}

export async function markFeedRead(feedId: string) {
  const { user, guestSessionId } = await getSession();
  if (!user && !guestSessionId) throw new Error("Unauthorized");

  const supabase = await createServiceClient();

  await supabase.rpc("mark_feed_read", {
    p_user_id: user?.id || null,
    p_guest_session_id: guestSessionId || null,
    p_feed_id: feedId,
  });

  revalidatePath("/feed");
}

export async function markCategoryRead(categoryId: string) {
  const { user, guestSessionId } = await getSession();
  if (!user && !guestSessionId) throw new Error("Unauthorized");

  const supabase = await createServiceClient();

  await supabase.rpc("mark_category_read", {
    p_user_id: user?.id || null,
    p_guest_session_id: guestSessionId || null,
    p_category_id: categoryId,
  });

  revalidatePath("/feed");
  revalidatePath("/category");
}

export async function markAllRead() {
  const { user, guestSessionId } = await getSession();
  if (!user && !guestSessionId) throw new Error("Unauthorized");

  const supabase = await createServiceClient();

  await supabase.rpc("mark_all_read", {
    p_user_id: user?.id || null,
    p_guest_session_id: guestSessionId || null,
  });

  revalidatePath("/feed");
  revalidatePath("/category");
}
