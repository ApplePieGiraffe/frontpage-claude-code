export type LayoutPreference = "list" | "compact" | "cards" | "magazine";
export type Theme = "light" | "dark" | "system";
export type HealthStatus = "active" | "stale" | "error";
export type EventType = "read" | "bookmark" | "open";

export interface Profile {
  id: string;
  display_name: string | null;
  layout_preference: LayoutPreference;
  refresh_interval: number;
  theme: Theme;
  created_at: string;
  updated_at: string;
}

export interface GuestSession {
  id: string;
  created_at: string;
  expires_at: string;
  layout_preference: LayoutPreference;
}

export interface Category {
  id: string;
  user_id: string | null;
  guest_session_id: string | null;
  name: string;
  sort_order: number;
  created_at: string;
}

export interface Feed {
  id: string;
  user_id: string | null;
  guest_session_id: string | null;
  category_id: string | null;
  feed_url: string;
  site_url: string | null;
  title: string;
  custom_title: string | null;
  description: string | null;
  favicon_url: string | null;
  health_status: HealthStatus;
  error_count: number;
  last_error: string | null;
  last_fetched_at: string | null;
  last_successful_fetch_at: string | null;
  etag: string | null;
  last_modified: string | null;
  created_at: string;
}

export interface FeedItem {
  id: string;
  feed_id: string;
  guid: string;
  title: string;
  description: string | null;
  content: string | null;
  author: string | null;
  url: string | null;
  image_url: string | null;
  published_at: string | null;
  ai_summary: string | null;
  ai_tags: string[] | null;
  created_at: string;
}

export interface ReadState {
  id: string;
  user_id: string | null;
  guest_session_id: string | null;
  feed_item_id: string;
  read_at: string;
}

export interface Bookmark {
  id: string;
  user_id: string | null;
  guest_session_id: string | null;
  feed_item_id: string;
  created_at: string;
}

export interface ReadingEvent {
  id: string;
  user_id: string | null;
  guest_session_id: string | null;
  feed_item_id: string | null;
  feed_id: string | null;
  category_id: string | null;
  event_type: EventType;
  event_date: string;
  created_at: string;
}

export interface FeedItemWithMeta extends FeedItem {
  feed: Pick<Feed, "id" | "title" | "custom_title" | "site_url" | "favicon_url">;
  is_read: boolean;
  is_bookmarked: boolean;
}

export interface CategoryWithCounts extends Category {
  feed_count: number;
  unread_count: number;
}

export interface FeedWithCounts extends Feed {
  item_count: number;
  unread_count: number;
}
