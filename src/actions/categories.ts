"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/supabase/auth-helpers";

export async function createCategory(name: string) {
  const { user, guestSessionId } = await getSession();
  if (!user && !guestSessionId) throw new Error("Unauthorized");

  const supabase = await createServiceClient();

  // Get current max sort_order
  const ownerFilter = user
    ? { user_id: user.id }
    : { guest_session_id: guestSessionId };

  const { data: existing } = await supabase
    .from("categories")
    .select("sort_order")
    .match(ownerFilter)
    .order("sort_order", { ascending: false })
    .limit(1);

  const sortOrder = existing && existing.length > 0 ? existing[0].sort_order + 1 : 0;

  const { data, error } = await supabase
    .from("categories")
    .insert({
      ...ownerFilter,
      name,
      sort_order: sortOrder,
    })
    .select()
    .single();

  if (error) throw error;

  revalidatePath("/feed");
  return data;
}

export async function renameCategory(categoryId: string, name: string) {
  const { user, guestSessionId } = await getSession();
  if (!user && !guestSessionId) throw new Error("Unauthorized");

  const supabase = await createServiceClient();

  let query = supabase
    .from("categories")
    .update({ name })
    .eq("id", categoryId);

  if (user) {
    query = query.eq("user_id", user.id);
  } else if (guestSessionId) {
    query = query.eq("guest_session_id", guestSessionId);
  }

  const { error } = await query;
  if (error) throw error;

  revalidatePath("/feed");
  revalidatePath("/category");
}

export async function deleteCategory(categoryId: string) {
  const { user, guestSessionId } = await getSession();
  if (!user && !guestSessionId) throw new Error("Unauthorized");

  const supabase = await createServiceClient();

  // First uncategorize feeds
  let feedsQuery = supabase
    .from("feeds")
    .update({ category_id: null })
    .eq("category_id", categoryId);

  if (user) {
    feedsQuery = feedsQuery.eq("user_id", user.id);
  } else if (guestSessionId) {
    feedsQuery = feedsQuery.eq("guest_session_id", guestSessionId);
  }

  await feedsQuery;

  // Delete category
  let query = supabase.from("categories").delete().eq("id", categoryId);
  if (user) {
    query = query.eq("user_id", user.id);
  } else if (guestSessionId) {
    query = query.eq("guest_session_id", guestSessionId);
  }

  const { error } = await query;
  if (error) throw error;

  revalidatePath("/feed");
  revalidatePath("/category");
}

export async function reorderCategories(
  orderedIds: string[]
) {
  const { user, guestSessionId } = await getSession();
  if (!user && !guestSessionId) throw new Error("Unauthorized");

  const supabase = await createServiceClient();

  for (let i = 0; i < orderedIds.length; i++) {
    let query = supabase
      .from("categories")
      .update({ sort_order: i })
      .eq("id", orderedIds[i]);

    if (user) {
      query = query.eq("user_id", user.id);
    } else if (guestSessionId) {
      query = query.eq("guest_session_id", guestSessionId);
    }

    await query;
  }

  revalidatePath("/feed");
}
