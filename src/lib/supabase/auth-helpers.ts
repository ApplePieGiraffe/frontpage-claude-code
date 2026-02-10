import { cookies } from "next/headers";
import { createClient } from "./server";

export async function getSession() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const cookieStore = await cookies();
  const guestSessionId = cookieStore.get("guest_session_id")?.value || null;

  return { user, guestSessionId, supabase };
}

export function getOwnerFilter(
  userId: string | null,
  guestSessionId: string | null
) {
  if (userId) return { user_id: userId };
  if (guestSessionId) return { guest_session_id: guestSessionId };
  throw new Error("No authenticated user or guest session");
}
