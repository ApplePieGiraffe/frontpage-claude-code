import { getCategories, getFeeds, getTotalUnreadCount } from "@/lib/supabase/queries";
import { getSession } from "@/lib/supabase/auth-helpers";
import { DashboardShell } from "@/components/layout/DashboardShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, guestSessionId } = await getSession();

  const [categories, feeds, totalUnread] = await Promise.all([
    getCategories(),
    getFeeds(),
    getTotalUnreadCount(),
  ]);

  const isGuest = !user && !!guestSessionId;

  let profile = null;
  if (user) {
    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();
    profile = data;
  }

  return (
    <DashboardShell
      categories={categories}
      feeds={feeds}
      totalUnread={totalUnread}
      user={
        user
          ? {
              email: user.email || "",
              displayName: profile?.display_name || user.email || "",
            }
          : null
      }
      isGuest={isGuest}
      layoutPreference={profile?.layout_preference || "list"}
    >
      {children}
    </DashboardShell>
  );
}
