-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Profiles table (extends auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  layout_preference TEXT DEFAULT 'list' CHECK (layout_preference IN ('list', 'compact', 'cards', 'magazine')),
  refresh_interval INTEGER DEFAULT 30 CHECK (refresh_interval IN (15, 30, 60, 0)),
  theme TEXT DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Guest sessions
CREATE TABLE guest_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '24 hours'),
  layout_preference TEXT DEFAULT 'list' CHECK (layout_preference IN ('list', 'compact', 'cards', 'magazine'))
);

-- Categories
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  guest_session_id UUID REFERENCES guest_sessions(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT owner_check CHECK (
    (user_id IS NOT NULL AND guest_session_id IS NULL) OR
    (user_id IS NULL AND guest_session_id IS NOT NULL)
  )
);

-- Feeds
CREATE TABLE feeds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  guest_session_id UUID REFERENCES guest_sessions(id) ON DELETE CASCADE,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  feed_url TEXT NOT NULL,
  site_url TEXT,
  title TEXT NOT NULL,
  custom_title TEXT,
  description TEXT,
  favicon_url TEXT,
  health_status TEXT DEFAULT 'active' CHECK (health_status IN ('active', 'stale', 'error')),
  error_count INTEGER DEFAULT 0,
  last_error TEXT,
  last_fetched_at TIMESTAMPTZ,
  last_successful_fetch_at TIMESTAMPTZ,
  etag TEXT,
  last_modified TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT feed_owner_check CHECK (
    (user_id IS NOT NULL AND guest_session_id IS NULL) OR
    (user_id IS NULL AND guest_session_id IS NOT NULL)
  )
);

-- Feed items
CREATE TABLE feed_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  feed_id UUID NOT NULL REFERENCES feeds(id) ON DELETE CASCADE,
  guid TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  content TEXT,
  author TEXT,
  url TEXT,
  image_url TEXT,
  published_at TIMESTAMPTZ,
  ai_summary TEXT,
  ai_tags TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_guid_per_feed UNIQUE (feed_id, guid)
);

-- Read states
CREATE TABLE read_states (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  guest_session_id UUID REFERENCES guest_sessions(id) ON DELETE CASCADE,
  feed_item_id UUID NOT NULL REFERENCES feed_items(id) ON DELETE CASCADE,
  read_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT read_owner_check CHECK (
    (user_id IS NOT NULL AND guest_session_id IS NULL) OR
    (user_id IS NULL AND guest_session_id IS NOT NULL)
  )
);

-- Bookmarks
CREATE TABLE bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  guest_session_id UUID REFERENCES guest_sessions(id) ON DELETE CASCADE,
  feed_item_id UUID NOT NULL REFERENCES feed_items(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT bookmark_owner_check CHECK (
    (user_id IS NOT NULL AND guest_session_id IS NULL) OR
    (user_id IS NULL AND guest_session_id IS NOT NULL)
  )
);

-- Reading events (for analytics)
CREATE TABLE reading_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  guest_session_id UUID REFERENCES guest_sessions(id) ON DELETE CASCADE,
  feed_item_id UUID REFERENCES feed_items(id) ON DELETE SET NULL,
  feed_id UUID REFERENCES feeds(id) ON DELETE SET NULL,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('read', 'bookmark', 'open')),
  event_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Digest cache
CREATE TABLE digest_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  digest_type TEXT NOT NULL CHECK (digest_type IN ('daily', 'weekly')),
  content JSONB NOT NULL,
  generated_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '24 hours')
);

-- Indexes for performance
CREATE INDEX idx_categories_user ON categories(user_id);
CREATE INDEX idx_categories_guest ON categories(guest_session_id);
CREATE INDEX idx_feeds_user ON feeds(user_id);
CREATE INDEX idx_feeds_guest ON feeds(guest_session_id);
CREATE INDEX idx_feeds_category ON feeds(category_id);
CREATE INDEX idx_feed_items_feed ON feed_items(feed_id);
CREATE INDEX idx_feed_items_published ON feed_items(published_at DESC);
CREATE INDEX idx_feed_items_title_trgm ON feed_items USING gin (title gin_trgm_ops);
CREATE INDEX idx_feed_items_description_trgm ON feed_items USING gin (description gin_trgm_ops);
CREATE INDEX idx_read_states_user ON read_states(user_id);
CREATE INDEX idx_read_states_guest ON read_states(guest_session_id);
CREATE INDEX idx_read_states_item ON read_states(feed_item_id);
CREATE INDEX idx_bookmarks_user ON bookmarks(user_id);
CREATE INDEX idx_bookmarks_guest ON bookmarks(guest_session_id);
CREATE INDEX idx_bookmarks_item ON bookmarks(feed_item_id);
CREATE INDEX idx_reading_events_user_date ON reading_events(user_id, event_date);
CREATE INDEX idx_reading_events_guest_date ON reading_events(guest_session_id, event_date);

-- Unique constraints to prevent duplicate reads/bookmarks
CREATE UNIQUE INDEX idx_unique_read_user ON read_states(user_id, feed_item_id) WHERE user_id IS NOT NULL;
CREATE UNIQUE INDEX idx_unique_read_guest ON read_states(guest_session_id, feed_item_id) WHERE guest_session_id IS NOT NULL;
CREATE UNIQUE INDEX idx_unique_bookmark_user ON bookmarks(user_id, feed_item_id) WHERE user_id IS NOT NULL;
CREATE UNIQUE INDEX idx_unique_bookmark_guest ON bookmarks(guest_session_id, feed_item_id) WHERE guest_session_id IS NOT NULL;

-- Helper functions
CREATE OR REPLACE FUNCTION mark_feed_read(
  p_user_id UUID DEFAULT NULL,
  p_guest_session_id UUID DEFAULT NULL,
  p_feed_id UUID DEFAULT NULL
) RETURNS void AS $$
BEGIN
  INSERT INTO read_states (user_id, guest_session_id, feed_item_id)
  SELECT p_user_id, p_guest_session_id, fi.id
  FROM feed_items fi
  WHERE fi.feed_id = p_feed_id
    AND NOT EXISTS (
      SELECT 1 FROM read_states rs
      WHERE rs.feed_item_id = fi.id
        AND (
          (p_user_id IS NOT NULL AND rs.user_id = p_user_id) OR
          (p_guest_session_id IS NOT NULL AND rs.guest_session_id = p_guest_session_id)
        )
    )
  ON CONFLICT DO NOTHING;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION mark_category_read(
  p_user_id UUID DEFAULT NULL,
  p_guest_session_id UUID DEFAULT NULL,
  p_category_id UUID DEFAULT NULL
) RETURNS void AS $$
BEGIN
  INSERT INTO read_states (user_id, guest_session_id, feed_item_id)
  SELECT p_user_id, p_guest_session_id, fi.id
  FROM feed_items fi
  JOIN feeds f ON fi.feed_id = f.id
  WHERE f.category_id = p_category_id
    AND NOT EXISTS (
      SELECT 1 FROM read_states rs
      WHERE rs.feed_item_id = fi.id
        AND (
          (p_user_id IS NOT NULL AND rs.user_id = p_user_id) OR
          (p_guest_session_id IS NOT NULL AND rs.guest_session_id = p_guest_session_id)
        )
    )
  ON CONFLICT DO NOTHING;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION mark_all_read(
  p_user_id UUID DEFAULT NULL,
  p_guest_session_id UUID DEFAULT NULL
) RETURNS void AS $$
BEGIN
  INSERT INTO read_states (user_id, guest_session_id, feed_item_id)
  SELECT p_user_id, p_guest_session_id, fi.id
  FROM feed_items fi
  JOIN feeds f ON fi.feed_id = f.id
  WHERE (
    (p_user_id IS NOT NULL AND f.user_id = p_user_id) OR
    (p_guest_session_id IS NOT NULL AND f.guest_session_id = p_guest_session_id)
  )
    AND NOT EXISTS (
      SELECT 1 FROM read_states rs
      WHERE rs.feed_item_id = fi.id
        AND (
          (p_user_id IS NOT NULL AND rs.user_id = p_user_id) OR
          (p_guest_session_id IS NOT NULL AND rs.guest_session_id = p_guest_session_id)
        )
    )
  ON CONFLICT DO NOTHING;
END;
$$ LANGUAGE plpgsql;

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.email));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- RLS Policies
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE feeds ENABLE ROW LEVEL SECURITY;
ALTER TABLE feed_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE read_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE reading_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE digest_cache ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read/update their own
CREATE POLICY profiles_select ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY profiles_update ON profiles FOR UPDATE USING (auth.uid() = id);

-- Categories: users can manage their own
CREATE POLICY categories_select ON categories FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY categories_insert ON categories FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY categories_update ON categories FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY categories_delete ON categories FOR DELETE USING (auth.uid() = user_id);

-- Feeds: users can manage their own
CREATE POLICY feeds_select ON feeds FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY feeds_insert ON feeds FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY feeds_update ON feeds FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY feeds_delete ON feeds FOR DELETE USING (auth.uid() = user_id);

-- Feed items: viewable if user owns the feed
CREATE POLICY feed_items_select ON feed_items FOR SELECT USING (
  EXISTS (SELECT 1 FROM feeds WHERE feeds.id = feed_items.feed_id AND feeds.user_id = auth.uid())
);

-- Read states: users manage their own
CREATE POLICY read_states_select ON read_states FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY read_states_insert ON read_states FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY read_states_delete ON read_states FOR DELETE USING (auth.uid() = user_id);

-- Bookmarks: users manage their own
CREATE POLICY bookmarks_select ON bookmarks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY bookmarks_insert ON bookmarks FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY bookmarks_delete ON bookmarks FOR DELETE USING (auth.uid() = user_id);

-- Reading events: users manage their own
CREATE POLICY reading_events_select ON reading_events FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY reading_events_insert ON reading_events FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Digest cache: users access their own
CREATE POLICY digest_cache_select ON digest_cache FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY digest_cache_insert ON digest_cache FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY digest_cache_delete ON digest_cache FOR DELETE USING (auth.uid() = user_id);
