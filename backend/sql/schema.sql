CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'viewer',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS countries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  iso2 CHAR(2) UNIQUE NOT NULL,
  iso3 CHAR(3),
  name TEXT NOT NULL,
  region TEXT,
  subregion TEXT,
  capital TEXT,
  population BIGINT DEFAULT 0,
  flag_emoji TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  timezone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT,
  description TEXT,
  olympic BOOLEAN DEFAULT FALSE,
  team_or_individual TEXT DEFAULT 'both',
  governing_body TEXT,
  popularity_rank INT DEFAULT 100,
  icon TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS clubs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  code TEXT,
  sport_id UUID REFERENCES sports(id) ON DELETE SET NULL,
  country_id UUID REFERENCES countries(id) ON DELETE SET NULL,
  league_name TEXT,
  league_code TEXT,
  city TEXT,
  stadium_name TEXT,
  stadium_capacity INT DEFAULT 0,
  founded_year INT,
  manager_name TEXT,
  nickname TEXT,
  primary_color TEXT DEFAULT '#e11d48',
  secondary_color TEXT DEFAULT '#09192f',
  crest_url TEXT,
  recent_photo_url TEXT,
  recent_video_url TEXT,
  stream_latency_ms INT DEFAULT 180,
  honors_summary TEXT,
  official_website TEXT,
  bio TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS festivals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  sport_id UUID REFERENCES sports(id) ON DELETE SET NULL,
  country_id UUID REFERENCES countries(id) ON DELETE SET NULL,
  city TEXT,
  season TEXT,
  start_month INT,
  end_month INT,
  description TEXT,
  official_url TEXT,
  status TEXT DEFAULT 'Active',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  sport_id UUID REFERENCES sports(id) ON DELETE SET NULL,
  country_id UUID REFERENCES countries(id) ON DELETE SET NULL,
  home_club_id UUID REFERENCES clubs(id) ON DELETE SET NULL,
  away_club_id UUID REFERENCES clubs(id) ON DELETE SET NULL,
  venue TEXT,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ,
  status TEXT DEFAULT 'Scheduled',
  home_team TEXT,
  away_team TEXT,
  home_score INT DEFAULT 0,
  away_score INT DEFAULT 0,
  stream_url TEXT,
  highlight_url TEXT,
  summary TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS news (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT UNIQUE,
  body TEXT,
  sport_id UUID REFERENCES sports(id) ON DELETE SET NULL,
  country_id UUID REFERENCES countries(id) ON DELETE SET NULL,
  club_id UUID REFERENCES clubs(id) ON DELETE SET NULL,
  cover_image TEXT,
  source TEXT,
  published_at TIMESTAMPTZ DEFAULT NOW(),
  featured BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'highlight',
  sport_id UUID REFERENCES sports(id) ON DELETE SET NULL,
  event_id UUID REFERENCES events(id) ON DELETE SET NULL,
  club_id UUID REFERENCES clubs(id) ON DELETE SET NULL,
  url TEXT NOT NULL,
  thumbnail TEXT,
  duration_sec INT DEFAULT 0,
  published_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE clubs ADD COLUMN IF NOT EXISTS slug TEXT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS short_name TEXT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS code TEXT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS sport_id UUID REFERENCES sports(id) ON DELETE SET NULL;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS country_id UUID REFERENCES countries(id) ON DELETE SET NULL;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS league_name TEXT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS league_code TEXT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS city TEXT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS stadium_name TEXT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS stadium_capacity INT DEFAULT 0;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS founded_year INT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS manager_name TEXT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS nickname TEXT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS primary_color TEXT DEFAULT '#e11d48';
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS secondary_color TEXT DEFAULT '#09192f';
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS crest_url TEXT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS recent_photo_url TEXT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS recent_video_url TEXT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS stream_latency_ms INT DEFAULT 180;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS honors_summary TEXT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS official_website TEXT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS bio TEXT;

ALTER TABLE events ADD COLUMN IF NOT EXISTS home_club_id UUID REFERENCES clubs(id) ON DELETE SET NULL;
ALTER TABLE events ADD COLUMN IF NOT EXISTS away_club_id UUID REFERENCES clubs(id) ON DELETE SET NULL;
ALTER TABLE events ADD COLUMN IF NOT EXISTS highlight_url TEXT;

ALTER TABLE news ADD COLUMN IF NOT EXISTS club_id UUID REFERENCES clubs(id) ON DELETE SET NULL;
ALTER TABLE news ADD COLUMN IF NOT EXISTS cover_image TEXT;

ALTER TABLE media ADD COLUMN IF NOT EXISTS club_id UUID REFERENCES clubs(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_clubs_league_code ON clubs(league_code);
CREATE INDEX IF NOT EXISTS idx_clubs_country_id ON clubs(country_id);
CREATE INDEX IF NOT EXISTS idx_clubs_sport_id ON clubs(sport_id);
CREATE INDEX IF NOT EXISTS idx_events_starts_at ON events(starts_at);
CREATE INDEX IF NOT EXISTS idx_events_status ON events(status);
CREATE INDEX IF NOT EXISTS idx_events_home_club ON events(home_club_id);
CREATE INDEX IF NOT EXISTS idx_events_away_club ON events(away_club_id);
CREATE INDEX IF NOT EXISTS idx_news_published_at ON news(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_media_published_at ON media(published_at DESC);
