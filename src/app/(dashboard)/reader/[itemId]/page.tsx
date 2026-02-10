import { getFeedItem, getFeedItems } from "@/lib/supabase/queries";
import { notFound } from "next/navigation";
import { ReaderView } from "@/components/feed/ReaderView";

interface Props {
  params: Promise<{ itemId: string }>;
}

export default async function ReaderPage({ params }: Props) {
  const { itemId } = await params;
  const item = await getFeedItem(itemId);

  if (!item) notFound();

  // Get adjacent items for next/prev navigation
  const { items: feedItems } = await getFeedItems({
    feedId: item.feed_id,
    limit: 100,
  });

  const currentIndex = feedItems.findIndex((i) => i.id === itemId);
  const prevItem = currentIndex > 0 ? feedItems[currentIndex - 1] : null;
  const nextItem =
    currentIndex < feedItems.length - 1 ? feedItems[currentIndex + 1] : null;

  return (
    <ReaderView
      item={item}
      prevItemId={prevItem?.id || null}
      nextItemId={nextItem?.id || null}
    />
  );
}
