export type User = {
  id: string;
  username: string;
  full_name?: string;
  role: string;
};

export type Tab =
  | 'dashboard'
  | 'live'
  | 'countries'
  | 'sports'
  | 'clubs'
  | 'festivals'
  | 'news'
  | 'media';

export type Country = {
  id: string;
  iso2: string;
  iso3?: string;
  name: string;
  region?: string;
  subregion?: string;
  capital?: string;
  population?: number;
  flag_emoji?: string;
  latitude?: number;
  longitude?: number;
  timezone?: string;
};

export type Sport = {
  id: string;
  slug: string;
  name: string;
  category?: string;
  description?: string;
  olympic?: boolean;
  team_or_individual?: string;
  governing_body?: string;
  popularity_rank?: number;
  icon?: string;
};

export type Club = {
  id: string;
  slug: string;
  name: string;
  short_name: string;
  code?: string;
  sport_id?: string;
  country_id?: string;
  league_name?: string;
  league_code?: string;
  city?: string;
  stadium_name?: string;
  stadium_capacity?: number;
  founded_year?: number;
  manager_name?: string;
  nickname?: string;
  primary_color?: string;
  secondary_color?: string;
  crest_url?: string;
  recent_photo_url?: string;
  recent_video_url?: string;
  stream_latency_ms?: number;
  honors_summary?: string;
  official_website?: string;
  bio?: string;
  sport_name?: string;
  sport_icon?: string;
  sport_slug?: string;
  country_name?: string;
  flag_emoji?: string;
  country_iso2?: string;
};

export type Festival = {
  id: string;
  name: string;
  sport_id?: string;
  country_id?: string;
  city?: string;
  season?: string;
  start_month?: number;
  end_month?: number;
  description?: string;
  sport_name?: string;
  sport_icon?: string;
  country_name?: string;
  flag_emoji?: string;
};

export type SportEvent = {
  id: string;
  title: string;
  sport_id?: string;
  country_id?: string;
  home_club_id?: string;
  away_club_id?: string;
  venue?: string;
  starts_at: string;
  ends_at?: string;
  status?: string;
  home_team?: string;
  away_team?: string;
  home_score?: number;
  away_score?: number;
  stream_url?: string;
  highlight_url?: string;
  summary?: string;
  sport_name?: string;
  sport_slug?: string;
  sport_icon?: string;
  country_name?: string;
  flag_emoji?: string;
  timezone?: string;
};

export type NewsItem = {
  id: string;
  title: string;
  slug?: string;
  body?: string;
  sport_id?: string;
  country_id?: string;
  club_id?: string;
  cover_image?: string;
  source?: string;
  published_at?: string;
  featured?: boolean;
  sport_name?: string;
  country_name?: string;
  flag_emoji?: string;
};

export type MediaItem = {
  id: string;
  title: string;
  kind?: string;
  sport_id?: string;
  event_id?: string;
  club_id?: string;
  url: string;
  thumbnail?: string;
  duration_sec?: number;
  published_at?: string;
  sport_name?: string;
  sport_icon?: string;
};

export type BootstrapPayload = {
  ok?: boolean;
  serverTime: string;
  countries: Country[];
  sports: Sport[];
  clubs: Club[];
  festivals: Festival[];
  events: SportEvent[];
  news: NewsItem[];
  media: MediaItem[];
};
