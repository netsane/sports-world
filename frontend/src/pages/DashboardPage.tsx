import { WEEKEND_FIXTURES, WEEKEND_STREAMS } from '../data/weekendSoccerData';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ResourceBackdrop } from '../components/ResourceBackdrop';
import { RedRingTitle } from '../components/RedRingTitle';
import { LittleHighlightsSofts } from '../components/LittleHighlightsSofts';
import { StatusBadge } from '../components/StatusBadge';
import { useData } from '../context/DataContext';
import { useClock } from '../hooks/useClock';
import { api, fetchFootballLeagues, type PlFixture, type PlLivePayload } from '../lib/api';
import { fmtDateTime, localInZone } from '../lib/format';
import { isDirectVideoUrl, resolveFixtureVisual, resolveSportVisual } from '../lib/sportResources';
import type { Country, SportEvent } from '../types';

type Props = {
  onOpenEvent: (event: SportEvent) => void;
  onOpenLive?: () => void;
  onOpenCountries?: () => void;
  onFocusFixture?: (fixture: PlFixture) => void;
};

type StreamLite = {
  id: string;
  title: string;
  source_type?: string;
  playback_url?: string;
  description?: string;
};

type CountrySortKey = 'name' | 'region' | 'capital' | 'population' | 'timezone' | 'iso2';

function OddsMini({ odds }: { odds: PlFixture['odds'] }) {
  if (!odds) return null;
  return (
    <div className="odds-row compact">
      <div className="odds-pill"><span>1</span><strong>{odds.home ?? '—'}</strong></div>
      <div className="odds-pill"><span>X</span><strong>{odds.draw ?? '—'}</strong></div>
      <div className="odds-pill"><span>2</span><strong>{odds.away ?? '—'}</strong></div>
    </div>
  );
}


function weekendBoardPayload(): PlLivePayload {
  const fixtures: PlFixture[] = WEEKEND_FIXTURES.map((f) => ({
    id: f.id,
    league: f.league,
    league_code: 'PL',
    home_team: f.home_team,
    away_team: f.away_team,
    home_score: f.status === 'done' ? f.home_score : null,
    away_score: f.status === 'done' ? f.away_score : null,
    status: f.status === 'live' ? 'Live' : f.status === 'scheduled' ? 'Scheduled' : 'Finished',
    status_detail: f.summary,
    starts_at: f.kickoff_eat,
    venue: f.venue,
    timezone: 'Africa/Addis_Ababa',
    odds: null,
  }));
  const live = fixtures.filter((f) => f.status === 'Live');
  const scheduled = fixtures.filter((f) => f.status === 'Scheduled');
  return {
    league: 'Premier League',
    league_code: 'PL',
    source: 'weekend-local',
    fetched_at: new Date().toISOString(),
    counts: {
      total: fixtures.length,
      live: live.length,
      scheduled: scheduled.length,
      final: fixtures.filter((f) => f.status === 'Finished').length,
    },
    fixtures,
    live,
    message: 'Local MW14–MW15 board',
  };
}

export function DashboardPage({ onOpenEvent, onOpenLive, onOpenCountries, onFocusFixture }: Props) {
  const { countries, clubs, sports, festivals, events, news, media, serverTime } = useData();
  const now = useClock();
  const [pl, setPl] = useState<PlLivePayload | null>(null);
  const [streams, setStreams] = useState<StreamLite[]>([]);
  const [leagueFilter, setLeagueFilter] = useState<'ALL' | 'PL' | 'LALIGA' | 'SERIEA' | 'BUNDESLIGA' | 'LIGUE1' | 'UCL'>('ALL');
  const [plFilter, setPlFilter] = useState<'all' | 'live' | 'scheduled' | 'final'>('all');

  const [cSearch, setCSearch] = useState('');
  const [cRegion, setCRegion] = useState('ALL');
  const [cSort, setCSort] = useState<CountrySortKey>('name');
  const [cAsc, setCAsc] = useState(true);
  const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);

  const loadLive = useCallback(async () => {
    const local = weekendBoardPayload();
    try {
      const remote = await fetchFootballLeagues(leagueFilter);
      // Merge: prefer remote if it has fixtures, else local week board
      if (remote?.fixtures?.length) setPl(remote);
      else setPl(local);
    } catch {
      setPl(local);
    }
    const fallbackStreams: StreamLite[] = [
      { id: 'soccer-now', title: 'SOCCER · NOW PLAYING', source_type: 'hls', playback_url: 'https://stream.mux.com/v69RSHhFelSm4701snP22dYz2jICy4E4FUyk02rW4gxRM.m3u8', description: 'Primary soccer live' },
      { id: 'soccer-b', title: 'SOCCER LIVE · Edge B', source_type: 'hls', playback_url: 'https://playertest.longtailvideo.com/adaptive/wowzaid3/playlist.m3u8', description: 'Standby live' },
      { id: 'soccer-c', title: 'SOCCER LIVE · Standby C', source_type: 'hls', playback_url: 'https://test-streams.mux.dev/test_001/stream.m3u8', description: 'Standby' },
      ...WEEKEND_STREAMS.filter((s) => s.status === 'live').slice(0, 4).map((s) => ({
        id: s.stream_key,
        title: s.title,
        source_type: 'hls',
        playback_url: s.stream_url,
        description: s.fixture_label,
      })),
    ];
    try {
      const res = await api<{ streams: StreamLite[] }>('/streams');
      setStreams(res.streams?.length ? res.streams : fallbackStreams);
    } catch {
      setStreams(fallbackStreams);
    }
  }, [leagueFilter]);

  useEffect(() => {
    void loadLive();
    const t = window.setInterval(() => void loadLive(), 40_000);
    return () => window.clearInterval(t);
  }, [loadLive]);

  const liveEvents = useMemo(
    () =>
      events.filter((e) => {
        if (e.status === 'Live') return true;
        const start = new Date(e.starts_at).getTime();
        const end = e.ends_at ? new Date(e.ends_at).getTime() : start + 2 * 3600 * 1000;
        return start <= now && end >= now;
      }),
    [events, now]
  );

  const plBoard = pl?.fixtures?.length ? pl.fixtures : weekendBoardPayload().fixtures;
  const plLive = plBoard.filter((f) => f.status === 'Live' || f.status === 'Scheduled');
  const todayBoard = plBoard.filter((f) => {
    if (!f.starts_at) return true;
    try {
      const d = new Date(f.starts_at).toLocaleDateString('en-CA', { timeZone: 'Africa/Addis_Ababa' });
      const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Addis_Ababa' });
      return d === today;
    } catch {
      return true;
    }
  });
  const plShown = useMemo(() => {
    if (plFilter === 'all') return plBoard;
    if (plFilter === 'live') return plBoard.filter((f) => f.status === 'Live');
    if (plFilter === 'scheduled') return plBoard.filter((f) => f.status === 'Scheduled');
    return plBoard.filter((f) => f.status === 'Final');
  }, [plBoard, plFilter]);

  const regions = useMemo(() => {
    const set = new Set<string>();
    countries.forEach((c) => { if (c.region) set.add(c.region); });
    return ['ALL', ...Array.from(set).sort()];
  }, [countries]);

  const countryRows = useMemo(() => {
    const q = cSearch.trim().toLowerCase();
    let list = countries.filter((c) => {
      if (cRegion !== 'ALL' && c.region !== cRegion) return false;
      if (!q) return true;
      return [c.name, c.capital, c.iso2, c.iso3, c.subregion, c.timezone]
        .map((x) => String(x || '').toLowerCase())
        .some((x) => x.includes(q));
    });
    list = [...list].sort((a, b) => {
      const av = a[cSort];
      const bv = b[cSort];
      if (cSort === 'population') {
        const d = Number(a.population || 0) - Number(b.population || 0);
        return cAsc ? d : -d;
      }
      const as = String(av ?? '').toLowerCase();
      const bs = String(bv ?? '').toLowerCase();
      if (as < bs) return cAsc ? -1 : 1;
      if (as > bs) return cAsc ? 1 : -1;
      return 0;
    });
    return list;
  }, [countries, cSearch, cRegion, cSort, cAsc]);

  function toggleSort(key: CountrySortKey) {
    if (cSort === key) setCAsc((v) => !v);
    else {
      setCSort(key);
      setCAsc(true);
    }
  }

  function sortLabel(key: CountrySortKey, label: string) {
    if (cSort !== key) return label;
    return `${label} ${cAsc ? '↑' : '↓'}`;
  }

  return (
    <div className="mobile-dash">
      {/* Sticky glass status bar */}
      <div className="mobile-status-bar glass-bar">
        <div>
          <span className="live-dot" />
          <strong>Live desk</strong>
          <span className="muted"> · {new Date(now).toLocaleTimeString()}</span>
        </div>
        <div className="mobile-status-actions">
          <button type="button" className="chip-btn" onClick={() => void loadLive()}>Refresh</button>
          <button type="button" className="chip-btn accent" onClick={onOpenLive}>Live TV</button>
        </div>
      </div>

      {/* KPI pills — mobile app style */}
      <div className="pill-row">
        <button type="button" className="stat-pill accent" onClick={onOpenLive}>
          <span>Matches live</span>
          <strong>{plLive.length}</strong>
        </button>
        <button type="button" className="stat-pill" onClick={() => setPlFilter('all')}>
          <span>Today board</span>
          <strong>{todayBoard.length || plBoard.length}</strong>
        </button>
        <button type="button" className="stat-pill accent" onClick={onOpenLive}>
          <span>Streams</span>
          <strong>{streams.length}</strong>
        </button>
        <button type="button" className="stat-pill">
          <span>Events live</span>
          <strong>{liveEvents.length || plLive.length}</strong>
        </button>
        <button type="button" className="stat-pill" onClick={onOpenCountries}>
          <span>Countries</span>
          <strong>{countries.length}</strong>
        </button>
        <button type="button" className="stat-pill">
          <span>Media</span>
          <strong>{media.length}</strong>
        </button>
      </div>

      <LittleHighlightsSofts clubs={clubs} events={events} news={news} onOpenLive={onOpenLive} />

      {/* Live streams horizontal */}
      <section className="glass-card section-block">
        <div className="section-head">
          <RedRingTitle title="Live streamings" latencyMs={120} />
          <button type="button" className="ghost" onClick={onOpenLive}>All channels</button>
        </div>
        <div className="h-scroll">
          {streams.map((s) => {
            const vis = resolveSportVisual(s.title, s.id);
            return (
              <article key={s.id} className="stream-tile has-media-bg" onClick={onOpenLive} role="button" tabIndex={0}>
                <ResourceBackdrop
                  variant="tile"
                  image={vis.image}
                  video={isDirectVideoUrl(s.playback_url) ? s.playback_url : vis.video}
                  primaryColor={vis.primaryColor}
                  secondaryColor={vis.secondaryColor}
                />
                <div className="stream-tile-screen">
                  <span className="badge live">ON AIR</span>
                  <span className="stream-tile-type">{s.source_type || 'live'}</span>
                </div>
                <div className="stream-tile-body">
                  <strong>{s.title}</strong>
                  <p className="muted">{s.description || 'Live transmission channel'}</p>
                </div>
              </article>
            );
          })}
          {!streams.length ? (
            <article className="stream-tile empty" onClick={onOpenLive} role="button" tabIndex={0}>
              <div className="stream-tile-screen dim">
                <span className="muted">Start a channel</span>
              </div>
              <div className="stream-tile-body">
                <strong>No active stream</strong>
                <p className="muted">Open Live TV · webcam / RTSP / HLS</p>
              </div>
            </article>
          ) : null}
        </div>
      </section>

      {/* Full Premier League board */}
      <section className="glass-card section-block">
        <div className="section-head">
          <RedRingTitle title="Premier League, La Liga & Top Leagues · Live" latencyMs={140} />
          <span className="muted">
            {pl?.source || 'feed'} · {pl?.fetched_at ? new Date(pl.fetched_at).toLocaleTimeString() : '—'}
          </span>
        </div>
        <div className="filter-chips">
          {([
            ['ALL', 'All Leagues'],
            ['PL', 'Premier League'],
            ['LALIGA', 'La Liga'],
            ['SERIEA', 'Serie A'],
            ['BUNDESLIGA', 'Bundesliga'],
            ['LIGUE1', 'Ligue 1'],
            ['UCL', 'Champions League'],
          ] as const).map(([code, name]) => (
            <button
              key={code}
              type="button"
              className={`filter-chip${leagueFilter === code ? ' active' : ''}`}
              onClick={() => setLeagueFilter(code)}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="filter-chips">
          {([
            ['all', `All (${plBoard.length})`],
            ['live', `Live (${plLive.length})`],
            ['scheduled', `Scheduled`],
            ['final', `Final`],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`filter-chip${plFilter === id ? ' active' : ''}`}
              onClick={() => setPlFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="match-list dense">
          {plShown.map((f) => {
            const vis = resolveFixtureVisual(f);
            return (
            <div
              key={f.id}
              className={`match-card has-media-bg${f.status === 'Live' ? ' is-live' : ''}`}
              onMouseEnter={() => onFocusFixture?.(f)}
              onClick={() => {
                onFocusFixture?.(f);
                onOpenLive?.();
              }}
              role="button"
              tabIndex={0}
            >
              <ResourceBackdrop
                variant="card"
                image={vis.image}
                video={vis.video}
                crestLeft={f.home_logo}
                crestRight={f.away_logo}
                primaryColor={vis.primaryColor}
                secondaryColor={vis.secondaryColor}
              />
              <div className="row">
                <div className="match-main">
                  <div className="teams">
                    {f.home_logo ? <img src={f.home_logo} alt="" className="team-crest" /> : null}
                    {f.home_team}
                    <span className="vs">vs</span>
                    {f.away_logo ? <img src={f.away_logo} alt="" className="team-crest" /> : null}
                    {f.away_team}
                  </div>
                  <div className="meta">
                    <StatusBadge status={f.status} /> {f.league ? ` · ${f.league}` : ''}
                    {f.status_detail ? ` · ${f.status_detail}` : ''}
                    {f.venue ? ` · ${f.venue}` : ''}
                    {f.starts_at ? ` · ${new Date(f.starts_at).toLocaleString()}` : ''}
                  </div>
                </div>
                <div className="score-block">
                  <div className="score">
                    {f.home_score ?? '–'}–{f.away_score ?? '–'}
                  </div>
                  {f.status === 'Live' ? <span className="live-pulse">LIVE</span> : null}
                </div>
              </div>
              <OddsMini odds={f.odds} />
            </div>
            );
          })}
          {!plShown.length ? (
            <p className="muted pad">No fixtures in this filter. Try All or refresh the feed.</p>
          ) : null}
        </div>
      </section>

      {/* Catalog live events */}
      <section className="glass-card section-block">
        <div className="section-head">
          <h2>Catalog live & next</h2>
          <span className="muted">Server {fmtDateTime(serverTime)}</span>
        </div>
        <div className="match-list dense">
          {[...liveEvents, ...events.filter((e) => new Date(e.starts_at).getTime() > now)].slice(0, 8).map((e) => {
            const vis = resolveSportVisual(e.sport_name, `${e.home_team}-${e.away_team}`);
            return (
            <div
              key={e.id}
              className="match-card has-media-bg"
              onClick={() => onOpenEvent(e)}
              role="button"
              tabIndex={0}
            >
              <ResourceBackdrop
                variant="card"
                image={vis.image}
                video={isDirectVideoUrl(e.highlight_url || e.stream_url) ? (e.highlight_url || e.stream_url) : vis.video}
                primaryColor={vis.primaryColor}
                secondaryColor={vis.secondaryColor}
              />
              <div className="row">
                <div>
                  <div className="teams">{e.home_team} vs {e.away_team}</div>
                  <div className="meta">
                    <StatusBadge status={e.status} /> {e.sport_icon} {e.sport_name} ·{' '}
                    {localInZone(e.starts_at, e.timezone)}
                  </div>
                </div>
                <div className="score">{e.home_score}:{e.away_score}</div>
              </div>
            </div>
            );
          })}
          {!events.length ? <p className="muted pad">No catalog events seeded yet.</p> : null}
        </div>
      </section>

      {/* Functional countries table */}
      <section className="glass-card section-block">
        <div className="section-head">
          <h2>Countries · all columns</h2>
          <button type="button" className="ghost" onClick={onOpenCountries}>Full directory</button>
        </div>
        <div className="controls wrap">
          <input
            placeholder="Search name, capital, ISO, timezone…"
            value={cSearch}
            onChange={(e) => setCSearch(e.target.value)}
          />
          <select value={cRegion} onChange={(e) => setCRegion(e.target.value)}>
            {regions.map((r) => (
              <option key={r} value={r}>{r === 'ALL' ? 'All regions' : r}</option>
            ))}
          </select>
          <span className="muted">{countryRows.length} rows</span>
        </div>
        <div className="table-scroll mobile-table">
          <table>
            <thead>
              <tr>
                <th>Flag</th>
                <th><button type="button" className="th-btn" onClick={() => toggleSort('name')}>{sortLabel('name', 'Name')}</button></th>
                <th><button type="button" className="th-btn" onClick={() => toggleSort('iso2')}>{sortLabel('iso2', 'ISO')}</button></th>
                <th><button type="button" className="th-btn" onClick={() => toggleSort('region')}>{sortLabel('region', 'Region')}</button></th>
                <th>Subregion</th>
                <th><button type="button" className="th-btn" onClick={() => toggleSort('capital')}>{sortLabel('capital', 'Capital')}</button></th>
                <th><button type="button" className="th-btn" onClick={() => toggleSort('population')}>{sortLabel('population', 'Population')}</button></th>
                <th><button type="button" className="th-btn" onClick={() => toggleSort('timezone')}>{sortLabel('timezone', 'Timezone')}</button></th>
              </tr>
            </thead>
            <tbody>
              {countryRows.slice(0, 40).map((c) => (
                <tr
                  key={c.id || c.iso2}
                  className={selectedCountry?.iso2 === c.iso2 ? 'selected' : ''}
                  onClick={() => setSelectedCountry(c)}
                >
                  <td style={{ fontSize: 20 }}>{c.flag_emoji}</td>
                  <td><strong>{c.name}</strong></td>
                  <td>{c.iso2}/{c.iso3 || '—'}</td>
                  <td>{c.region || '—'}</td>
                  <td>{c.subregion || '—'}</td>
                  <td>{c.capital || '—'}</td>
                  <td>{Number(c.population || 0).toLocaleString()}</td>
                  <td>{c.timezone || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {selectedCountry ? (
          <div className="country-detail glass-inset">
            <div className="row">
              <span style={{ fontSize: 28 }}>{selectedCountry.flag_emoji}</span>
              <div>
                <strong>{selectedCountry.name}</strong>
                <div className="muted">
                  {selectedCountry.capital || '—'} · {selectedCountry.region} / {selectedCountry.subregion} ·{' '}
                  {selectedCountry.timezone}
                </div>
              </div>
              <button type="button" className="ghost" onClick={onOpenCountries}>Open directory</button>
            </div>
          </div>
        ) : null}
      </section>

      {/* Bottom grid: news + sports */}
      <div className="mobile-two">
        <section className="glass-card section-block">
          <div className="section-head"><h2>News</h2></div>
          <div className="card-list tight">
            {news.slice(0, 4).map((n) => {
              const vis = resolveSportVisual(n.sport_name, n.title);
              return (
                <article key={n.id} className="soft-card has-media-bg">
                  <ResourceBackdrop
                    variant="card"
                    image={n.cover_image || vis.image}
                    video={vis.video}
                    primaryColor={vis.primaryColor}
                    secondaryColor={vis.secondaryColor}
                  />
                  <h3>{n.featured ? '★ ' : ''}{n.title}</h3>
                  <p className="muted">{n.flag_emoji} {n.country_name} · {n.sport_name}</p>
                </article>
              );
            })}
          </div>
        </section>
        <section className="glass-card section-block">
          <div className="section-head"><h2>Sports · {sports.length}</h2></div>
          <div className="chip-cloud">
            {sports.slice(0, 16).map((s) => (
              <span key={s.id} className="cloud-chip">{s.icon} {s.name}</span>
            ))}
          </div>
          <p className="muted pad">{festivals.length} festivals linked for planning</p>
        </section>
      </div>
    </div>
  );
}
