-- Premier League Matchweek 14 (Dec 5-6, 2026) Streaming Channels
CREATE TABLE IF NOT EXISTS live_streams (
  id SERIAL PRIMARY KEY,
  stream_key VARCHAR(120) UNIQUE NOT NULL,
  title VARCHAR(255) NOT NULL,
  sport VARCHAR(80) NOT NULL,
  competition VARCHAR(120) NOT NULL,
  stream_url TEXT NOT NULL,
  fallback_url TEXT,
  protocol VARCHAR(20) DEFAULT 'hls',
  status VARCHAR(30) DEFAULT 'replay',
  viewers_count INTEGER DEFAULT 0,
  updated_at TIMESTAMP DEFAULT NOW()
);

INSERT INTO live_streams (stream_key, title, sport, competition, stream_url, fallback_url, protocol, status, viewers_count)
VALUES
  ('pl-mw14-che-liv', 'Chelsea 3-0 Liverpool — Stamford Bridge', 'football', 'Premier League', 'http://localhost:8888/pl-mw14-che-liv/index.m3u8', 'rtsp://localhost:8554/pl-mw14-che-liv', 'hls', 'replay', 0),
  ('pl-mw14-bou-hul', 'Bournemouth 0-2 Hull City — Vitality Stadium', 'football', 'Premier League', 'http://localhost:8888/pl-mw14-bou-hul/index.m3u8', 'rtsp://localhost:8554/pl-mw14-bou-hul', 'hls', 'replay', 0),
  ('pl-mw14-avl-cry', 'Aston Villa 3-3 Crystal Palace — Villa Park', 'football', 'Premier League', 'http://localhost:8888/pl-mw14-avl-cry/index.m3u8', 'rtsp://localhost:8554/pl-mw14-avl-cry', 'hls', 'replay', 0),
  ('pl-mw14-lee-ips', 'Leeds United 2-1 Ipswich Town — Elland Road', 'football', 'Premier League', 'http://localhost:8888/pl-mw14-lee-ips/index.m3u8', 'rtsp://localhost:8554/pl-mw14-lee-ips', 'hls', 'replay', 0),
  ('pl-mw14-mun-cov', 'Manchester United 3-1 Coventry City — Old Trafford', 'football', 'Premier League', 'http://localhost:8888/pl-mw14-mun-cov/index.m3u8', 'rtsp://localhost:8554/pl-mw14-mun-cov', 'hls', 'replay', 0),
  ('pl-mw14-nfo-bha', 'Nottingham Forest 0-0 Brighton — City Ground', 'football', 'Premier League', 'http://localhost:8888/pl-mw14-nfo-bha/index.m3u8', 'rtsp://localhost:8554/pl-mw14-nfo-bha', 'hls', 'replay', 0),
  ('pl-mw14-bre-mci', 'Brentford 1-1 Manchester City — Gtech Community Stadium', 'football', 'Premier League', 'http://localhost:8888/pl-mw14-bre-mci/index.m3u8', 'rtsp://localhost:8554/pl-mw14-bre-mci', 'hls', 'replay', 0),
  ('pl-mw14-eve-ful', 'Everton 2-2 Fulham — Hill Dickinson Stadium', 'football', 'Premier League', 'http://localhost:8888/pl-mw14-eve-ful/index.m3u8', 'rtsp://localhost:8554/pl-mw14-eve-ful', 'hls', 'replay', 0),
  ('pl-mw14-new-sun', 'Newcastle 0-1 Sunderland — St. James'' Park', 'football', 'Premier League', 'http://localhost:8888/pl-mw14-new-sun/index.m3u8', 'rtsp://localhost:8554/pl-mw14-new-sun', 'hls', 'replay', 0),
  ('pl-mw14-tot-ars', 'Tottenham 1-1 Arsenal — Tottenham Hotspur Stadium', 'football', 'Premier League', 'http://localhost:8888/pl-mw14-tot-ars/index.m3u8', 'rtsp://localhost:8554/pl-mw14-tot-ars', 'hls', 'replay', 0)
ON CONFLICT (stream_key) DO UPDATE SET
  title = EXCLUDED.title,
  stream_url = EXCLUDED.stream_url,
  fallback_url = EXCLUDED.fallback_url,
  status = EXCLUDED.status,
  updated_at = NOW();
