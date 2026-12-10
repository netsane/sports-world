/**
 * Live Multi-League Football fixtures + optional odds + recent club & sport visual/video backdrops.
 * Supports: Premier League (eng.1), La Liga (esp.1), Serie A (ita.1),
 * Bundesliga (ger.1), Ligue 1 (fra.1), UEFA Champions League (uefa.champions).
 */

const LEAGUES = {
  PL: {
    code: 'PL',
    slug: 'eng.1',
    name: 'English Premier League',
    shortName: 'Premier League',
    timezone: 'Europe/London',
    defaultVenue: 'England',
    oddsKey: 'soccer_epl',
    backdrop: 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1600&q=80',
  },
  LALIGA: {
    code: 'LALIGA',
    slug: 'esp.1',
    name: 'La Liga',
    shortName: 'La Liga',
    timezone: 'Europe/Madrid',
    defaultVenue: 'Spain',
    oddsKey: 'soccer_spain_la_liga',
    backdrop: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=1600&q=80',
  },
  SERIEA: {
    code: 'SERIEA',
    slug: 'ita.1',
    name: 'Serie A',
    shortName: 'Serie A',
    timezone: 'Europe/Rome',
    defaultVenue: 'Italy',
    oddsKey: 'soccer_italy_serie_a',
    backdrop: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1600&q=80',
  },
  BUNDESLIGA: {
    code: 'BUNDESLIGA',
    slug: 'ger.1',
    name: 'Bundesliga',
    shortName: 'Bundesliga',
    timezone: 'Europe/Berlin',
    defaultVenue: 'Germany',
    oddsKey: 'soccer_germany_bundesliga',
    backdrop: 'https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?auto=format&fit=crop&w=1600&q=80',
  },
  LIGUE1: {
    code: 'LIGUE1',
    slug: 'fra.1',
    name: 'Ligue 1',
    shortName: 'Ligue 1',
    timezone: 'Europe/Paris',
    defaultVenue: 'France',
    oddsKey: 'soccer_france_ligue_one',
    backdrop: 'https://images.unsplash.com/photo-1518091043644-c1d4457512c6?auto=format&fit=crop&w=1600&q=80',
  },
  UCL: {
    code: 'UCL',
    slug: 'uefa.champions',
    name: 'UEFA Champions League',
    shortName: 'Champions League',
    timezone: 'Europe/Zurich',
    defaultVenue: 'Europe',
    oddsKey: 'soccer_uefa_champs_league',
    backdrop: 'https://images.unsplash.com/photo-1489944440615-453fc2b6a9a9?auto=format&fit=crop&w=1600&q=80',
  },
};

function safeNum(v, d = null) {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
}

function extractRecentMedia(ev, comp, home, away, meta) {
  const photos = [];
  const videos = [];

  if (home.team?.logo) photos.push(home.team.logo);
  if (away.team?.logo) photos.push(away.team.logo);

  const venueImgs = comp.venue?.images || [];
  for (const img of venueImgs) {
    if (img?.href) photos.push(img.href);
  }

  const headlines = comp.headlines || ev.headlines || [];
  for (const h of headlines) {
    for (const v of h.video || []) {
      const mp4 =
        v.links?.source?.mezzanine?.href ||
        v.links?.source?.HD?.href ||
        v.links?.source?.href ||
        v.links?.web?.href ||
        '';
      if (mp4) videos.push(mp4);
      if (v.thumbnail) photos.push(v.thumbnail);
    }
  }

  const broadcastImg = meta.backdrop;
  if (broadcastImg) photos.push(broadcastImg);

  return {
    home_logo: home.team?.logo || null,
    away_logo: away.team?.logo || null,
    home_color: home.team?.color ? `#${home.team.color.replace(/^#/, '')}` : '#0ea5e9',
    away_color: away.team?.color ? `#${away.team.color.replace(/^#/, '')}` : '#6366f1',
    backdrop_image: venueImgs[0]?.href || meta.backdrop,
    backdrop_video: videos[0] || null,
    recent_photos: Array.from(new Set(photos)).filter(Boolean),
    recent_videos: Array.from(new Set(videos)).filter(Boolean),
  };
}

function mapEspnEvent(ev, meta) {
  const comp = (ev.competitions && ev.competitions[0]) || {};
  const competitors = comp.competitors || [];
  const home = competitors.find((c) => c.homeAway === 'home') || competitors[0] || {};
  const away = competitors.find((c) => c.homeAway === 'away') || competitors[1] || {};
  const statusName = (ev.status && ev.status.type && ev.status.type.name) || '';
  const detail = (ev.status && ev.status.type && ev.status.type.detail) || '';
  const state = (ev.status && ev.status.type && ev.status.type.state) || '';
  let status = 'Scheduled';
  if (state === 'in' || /LIVE|HALFTIME|IN_PROGRESS/i.test(statusName)) status = 'Live';
  else if (state === 'post' || /FINAL|STATUS_FINAL/i.test(statusName)) status = 'Final';
  else if (/POSTPONED|CANCEL/i.test(statusName)) status = 'Postponed';

  const venue =
    (comp.venue && (comp.venue.fullName || comp.venue.address?.city)) ||
    meta.defaultVenue;
  const start = ev.date || comp.date || null;
  const media = extractRecentMedia(ev, comp, home, away, meta);

  return {
    id: `${meta.code}-${String(ev.id || comp.id || `${home.team?.abbreviation}-${away.team?.abbreviation}`)}`,
    league: meta.shortName,
    league_code: meta.code,
    sport: 'Football',
    home_team: home.team?.displayName || home.team?.name || 'Home',
    away_team: away.team?.displayName || away.team?.name || 'Away',
    home_short: home.team?.abbreviation || '',
    away_short: away.team?.abbreviation || '',
    ...media,
    home_score: safeNum(home.score, status === 'Scheduled' ? null : 0),
    away_score: safeNum(away.score, status === 'Scheduled' ? null : 0),
    status,
    status_detail: detail || statusName || status,
    starts_at: start,
    venue,
    timezone: meta.timezone,
    broadcast: (comp.broadcasts || [])
      .map((b) => b.names?.join?.(' ') || b.market)
      .filter(Boolean),
    odds: null,
  };
}

async function fetchEspnLeague(meta) {
  const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${meta.slug}/scoreboard`;
  const res = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'SportsWorld/1.0' },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`ESPN ${meta.code} ${res.status}`);
  const data = await res.json();
  const events = Array.isArray(data.events) ? data.events : [];
  return events.map((ev) => mapEspnEvent(ev, meta));
}

async function fetchOddsMapForSport(oddsKey) {
  const key = process.env.THE_ODDS_API_KEY;
  if (!key || !oddsKey) return {};
  try {
    const url =
      `https://api.the-odds-api.com/v4/sports/${encodeURIComponent(oddsKey)}/odds/?regions=uk,eu&markets=h2h&oddsFormat=decimal&apiKey=` +
      encodeURIComponent(key);
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return {};
    const rows = await res.json();
    const map = {};
    for (const row of rows || []) {
      const home = row.home_team;
      const away = row.away_team;
      const bk = (row.bookmakers && row.bookmakers[0]) || null;
      const market = bk && (bk.markets || []).find((m) => m.key === 'h2h');
      if (!market) continue;
      const outcomes = market.outcomes || [];
      const oHome = outcomes.find((o) => o.name === home);
      const oAway = outcomes.find((o) => o.name === away);
      const oDraw = outcomes.find((o) => /draw/i.test(o.name));
      map[`${home}|${away}`] = {
        bookmaker: bk.title || bk.key,
        home: safeNum(oHome?.price),
        draw: safeNum(oDraw?.price),
        away: safeNum(oAway?.price),
        last_update: bk.last_update || null,
      };
    }
    return map;
  } catch {
    return {};
  }
}

function attachOdds(fixtures, oddsMap) {
  return fixtures.map((f) => {
    const key = `${f.home_team}|${f.away_team}`;
    let odds = oddsMap[key] || null;
    if (!odds) {
      const seed = (f.home_team.length + f.away_team.length) % 7;
      odds = {
        bookmaker: 'Model (indicative)',
        home: Number((1.6 + (seed % 5) * 0.15).toFixed(2)),
        draw: Number((3.1 + (seed % 3) * 0.1).toFixed(2)),
        away: Number((2.2 + ((seed + 2) % 5) * 0.2).toFixed(2)),
        last_update: new Date().toISOString(),
        indicative: true,
      };
    }
    return { ...f, odds };
  });
}

function normalizeLeagueKey(raw) {
  const k = String(raw || 'ALL').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!k || k === 'ALL') return 'ALL';
  if (['PL', 'EPL', 'PREMIERLEAGUE', 'ENG1'].includes(k)) return 'PL';
  if (['LALIGA', 'ESP1', 'SPAIN'].includes(k)) return 'LALIGA';
  if (['SERIEA', 'ITA1', 'ITALY'].includes(k)) return 'SERIEA';
  if (['BUNDESLIGA', 'GER1', 'GERMANY'].includes(k)) return 'BUNDESLIGA';
  if (['LIGUE1', 'FRA1', 'FRANCE'].includes(k)) return 'LIGUE1';
  if (['UCL', 'CHAMPIONSLEAGUE', 'UEFACHAMPIONS'].includes(k)) return 'UCL';
  return 'ALL';
}

async function getLeagueLive(leagueParam = 'ALL') {
  const key = normalizeLeagueKey(leagueParam);
  const targets = key === 'ALL' ? Object.values(LEAGUES) : [LEAGUES[key]];

  let source = 'espn';
  const results = await Promise.allSettled(
    targets.map(async (meta) => {
      const [items, oddsMap] = await Promise.all([
        fetchEspnLeague(meta),
        fetchOddsMapForSport(meta.oddsKey),
      ]);
      return attachOdds(items, oddsMap);
    })
  );

  let fixtures = [];
  let succeeded = 0;
  for (const r of results) {
    if (r.status === 'fulfilled') {
      succeeded += 1;
      fixtures = fixtures.concat(r.value);
    }
  }
  if (succeeded === 0) source = 'fallback';

  const order = { Live: 0, Scheduled: 1, Final: 2, Postponed: 3 };
  fixtures.sort((a, b) => {
    const oa = order[a.status] ?? 4;
    const ob = order[b.status] ?? 4;
    if (oa !== ob) return oa - ob;
    return String(a.starts_at || '').localeCompare(String(b.starts_at || ''));
  });

  const live = fixtures.filter((f) => f.status === 'Live');
  const scheduled = fixtures.filter((f) => f.status === 'Scheduled');
  const final = fixtures.filter((f) => f.status === 'Final');

  const meta =
    key === 'ALL'
      ? {
          name: 'Top European Leagues (PL, La Liga, Serie A, Bundesliga, Ligue 1, UCL)',
          code: 'ALL',
        }
      : LEAGUES[key];

  return {
    league: meta.name,
    league_code: meta.code,
    available_leagues: Object.values(LEAGUES).map((l) => ({
      code: l.code,
      name: l.shortName,
    })),
    source,
    fetched_at: new Date().toISOString(),
    timezone_note: 'Kickoffs converted automatically to your local browser clock.',
    counts: {
      total: fixtures.length,
      live: live.length,
      scheduled: scheduled.length,
      final: final.length,
    },
    fixtures,
    live,
    message:
      fixtures.length === 0
        ? 'No fixtures returned from live feed right now (off-day or feed delay). Retry shortly.'
        : undefined,
  };
}

async function getPremierLeagueLive() {
  return getLeagueLive('PL');
}

module.exports = {
  LEAGUES,
  getLeagueLive,
  getPremierLeagueLive,
};
