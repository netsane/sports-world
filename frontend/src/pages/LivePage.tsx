import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { LiveStreams } from '../components/LiveStreams';
import { currentUser } from '../lib/api';
import { ResourceBackdrop } from '../components/ResourceBackdrop';
import { StatusBadge } from '../components/StatusBadge';
import { useData } from '../context/DataContext';
import { useClock } from '../hooks/useClock';
import { fetchFootballLeagues, type PlFixture, type PlLivePayload } from '../lib/api';
import { fmtDateTime, fmtEat, fmtEatTime, localInZone, rollKickoffToUpcoming } from '../lib/format';
import { resolveFixtureVisual } from '../lib/sportResources';
import {
  WEEKEND_FIXTURES,
  WEEKEND_HIGHLIGHTS,
  WEEKEND_STREAMS,
} from '../data/weekendSoccerData';
import type { SportEvent } from '../types';

type Props = {
  activeEvent: SportEvent | null;
  onSelect: (event: SportEvent) => void;
  onFocusFixture?: (fixture: PlFixture) => void;
};

function OddsBlock({ odds }: { odds: PlFixture['odds'] }) {
  if (!odds) return null;
  return (
    <div className="odds-row">
      <div className="odds-pill">
        <span>Home {odds.indicative ? '· model' : ''}</span>
        <strong>{odds.home ?? '—'}</strong>
      </div>
      <div className="odds-pill">
        <span>Draw</span>
        <strong>{odds.draw ?? '—'}</strong>
      </div>
      <div className="odds-pill">
        <span>Away</span>
        <strong>{odds.away ?? '—'}</strong>
      </div>
    </div>
  );
}

function weekendToPlFixtures(): PlFixture[] {
  return WEEKEND_FIXTURES.map((f) => {
    const st =
      f.status === 'live'
        ? 'Live'
        : f.status === 'scheduled'
          ? 'Scheduled'
          : 'Finished';
    return {
      id: f.id,
      league: f.league,
      league_code: 'PL',
      home_team: f.home_team,
      away_team: f.away_team,
      home_short: f.home_team,
      away_short: f.away_team,
      home_score: f.status === 'done' ? f.home_score : null,
      away_score: f.status === 'done' ? f.away_score : null,
      status: st,
      status_detail: f.summary,
      starts_at: f.kickoff_eat,
      venue: f.venue,
      timezone: 'Africa/Addis_Ababa',
      odds: null,
    };
  });
}

/** Public live HLS that is always on (CORS *). Used when local MediaMTX is down. */
const ALWAYS_ON_LIVE =
  'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8';

function isLocalEncoderUrl(url?: string | null): boolean {
  if (!url) return false;
  return /localhost|127\.0\.0\.1|:8888|:8554|:8889/i.test(url);
}

/**
 * Prefer a playable source for the fixture.
 * Skip dead local MediaMTX paths (they cause 403/CORS in the browser).
 * Fall back to YouTube highlight, then always-on public live HLS.
 */
/** Always playable: HLS primary per fixture, then YouTube fallback. */
function playUrlForFixture(fixtureId?: string, _home?: string, _away?: string): string {
  if (!fixtureId) return ALWAYS_ON_LIVE;
  const stream = WEEKEND_STREAMS.find((s) => s.fixture_id === fixtureId);
  if (!stream) return ALWAYS_ON_LIVE;
  const pick = (u?: string | null) => (u && !isLocalEncoderUrl(u) ? u : '');
  return pick(stream.stream_url) || pick(stream.highlight_url) || pick(stream.fallback_url) || ALWAYS_ON_LIVE;
}

export function LivePage({ activeEvent, onSelect, onFocusFixture }: Props) {
  const { events, media } = useData();
  const user = currentUser();
  const now = useClock();
  const [pl, setPl] = useState<PlLivePayload | null>(null);
  const [plError, setPlError] = useState('');
  const [busy, setBusy] = useState(false);
  const [leagueFilter, setLeagueFilter] = useState<
    'ALL' | 'PL' | 'LALIGA' | 'SERIEA' | 'BUNDESLIGA' | 'LIGUE1' | 'UCL'
  >('ALL');
  const [selectedPl, setSelectedPl] = useState<PlFixture | null>(null);

  // Stage starts empty so LiveStreams opens on its LIVE channel list (not highlights)
  const first = WEEKEND_FIXTURES[0];
  const [stageUrl, setStageUrl] = useState('');
  const [stageTitle, setStageTitle] = useState('Live TV · On air');
  const [selectedFixtureId, setSelectedFixtureId] = useState(first?.id || '');
  const [boardTransmission, setBoardTransmission] = useState<{
    id: string;
    home: string;
    away: string;
    kickoffEat?: string;
    status?: string;
    league?: string;
  } | null>(null);
  const [stageTicket, setStageTicket] = useState(0);

  const mw14Fixtures = useMemo(() => weekendToPlFixtures(), []);

  const playFixture = useCallback(
    (fixtureId: string, home: string, away: string, scoreLine?: string) => {
      const url = playUrlForFixture(fixtureId, home, away);
      const wk = WEEKEND_FIXTURES.find((f) => f.id === fixtureId);
      const asPl = mw14Fixtures.find((m) => m.id === fixtureId);
      setSelectedFixtureId(fixtureId);
      const day = wk?.match_day ? ` · ${wk.match_day}` : '';
      setStageTitle(`SOCCER · ${home} vs ${away}${day}`);
      setStageUrl(url || ALWAYS_ON_LIVE);
      setStageTicket((n) => n + 1);
      if (asPl) {
        setSelectedPl(asPl);
        onFocusFixture?.(asPl);
      }
      const statusLabel =
        wk?.status === 'live' || asPl?.status === 'Live'
          ? 'Live'
          : wk?.status === 'done' || asPl?.status === 'Finished'
            ? 'Full time'
            : 'Scheduled';
      setBoardTransmission({
        id: fixtureId,
        home,
        away,
        kickoffEat: wk?.kickoff_eat || asPl?.starts_at || undefined,
        status: statusLabel,
        league: asPl?.league || wk?.league || 'Premier League',
      });
      // Upper stage + full screen play
      window.requestAnimationFrame(() => {
        document.getElementById('live-tv-stage-anchor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    },
    [mw14Fixtures, onFocusFixture]
  );

  const loadPl = useCallback(async () => {
    setBusy(true);
    setPlError('');
    try {
      const data = await fetchFootballLeagues(leagueFilter);
      setPl(data);
      setSelectedPl((prev) => {
        if (prev) return prev;
        if (data?.live?.[0]) return data.live[0];
        if (data?.fixtures?.[0]) return data.fixtures[0];
        return mw14Fixtures[0] || null;
      });
    } catch (e: unknown) {
      setPlError(e instanceof Error ? e.message : 'Failed to load live leagues');
      setSelectedPl((prev) => prev || mw14Fixtures[0] || null);
    } finally {
      setBusy(false);
    }
  }, [leagueFilter, mw14Fixtures]);

  useEffect(() => {
    void loadPl();
    const t = window.setInterval(() => void loadPl(), 60_000);
    return () => window.clearInterval(t);
  }, [loadPl]);

  /** Only LIVE NOW + UPCOMING — no finished results board */
  const liveNow = useMemo(() => {
    const fromApi = (pl?.live || []).filter(
      (f) => /live|inplay|1h|2h|ht|in progress/i.test(String(f.status || ''))
    );
    if (fromApi.length) return fromApi;
    return (pl?.fixtures || []).filter((f) =>
      /live|inplay|1h|2h|ht/i.test(String(f.status || ''))
    );
  }, [pl]);

  const upcoming = useMemo(() => {
    const list = [
      ...(pl?.fixtures || []),
      ...mw14Fixtures.filter((m) => !(pl?.fixtures || []).some((a) => a.id === m.id)),
    ];
    const seen = new Set<string>();
    return list
      .filter((f) => {
        const st = String(f.status || '').toLowerCase();
        if (/live|inplay|1h|2h|ht|finished|ft|final|ended|aet|pen/i.test(st)) return false;
        if (seen.has(f.id)) return false;
        seen.add(f.id);
        // Keep scheduled / not started / timed
        return /sched|not.?start|timed|ns|upcoming|fixture/i.test(st) || !st || st === 'scheduled';
      })
      .sort((a, b) => {
        const ta = a.starts_at ? new Date(a.starts_at).getTime() : 0;
        const tb = b.starts_at ? new Date(b.starts_at).getTime() : 0;
        return ta - tb;
      })
      .slice(0, 24);
  }, [pl, mw14Fixtures]);


  const liveNowBoard = useMemo(() => {
    return mw14Fixtures.filter((f) => {
      if (f.status === 'Live') return true;
      if (!f.starts_at) return false;
      const start = Date.parse(f.starts_at);
      if (!Number.isFinite(start)) return false;
      return now >= start && now <= start + 2.5 * 3600 * 1000;
    });
  }, [mw14Fixtures, now]);

  const thisWeekFixtures = useMemo(
    () =>
      mw14Fixtures.filter((f) => {
        const wk = WEEKEND_FIXTURES.find((w) => w.id === f.id);
        return wk?.window === 'this_weekend' || String(wk?.event_week || '').startsWith('16');
      }),
    [mw14Fixtures]
  );
  const lastWeekFixtures = useMemo(
    () =>
      mw14Fixtures
        .filter((f) => {
          const wk = WEEKEND_FIXTURES.find((w) => w.id === f.id);
          return (
            wk?.window === 'last_week' ||
            String(wk?.event_week || '').startsWith('14') ||
            String(wk?.event_week || '').startsWith('15')
          );
        })
        // Closest first: Dec 14 → 13 → 12 → 6 → 5
        .sort((a, b) => String(b.starts_at || '').localeCompare(String(a.starts_at || ''))),
    [mw14Fixtures]
  );


  /** Dec 12–13–14 MW15 — all 10 PL recent results */
  const recentDec1214 = useMemo(
    () =>
      mw14Fixtures
        .filter((f) => {
          const wk = WEEKEND_FIXTURES.find((w) => w.id === f.id);
          const kick = String(wk?.kickoff_eat || f.starts_at || '');
          return String(wk?.event_week || '').startsWith('15') || /2026-12-1[2-4]/.test(kick);
        })
        .sort((a, b) => String(a.starts_at || '').localeCompare(String(b.starts_at || ''))),
    [mw14Fixtures]
  );

  /** Dec 19–20 — tomorrow / upcoming weekend */
  const tomorrowFixtures = useMemo(
    () =>
      mw14Fixtures
        .filter((f) => {
          const wk = WEEKEND_FIXTURES.find((w) => w.id === f.id);
          const kick = String(wk?.kickoff_eat || f.starts_at || '');
          return (
            wk?.window === 'this_weekend' ||
            String(wk?.event_week || '').startsWith('16') ||
            /2026-12-19|2026-12-20/.test(kick)
          );
        })
        .sort((a, b) => String(a.starts_at || '').localeCompare(String(b.starts_at || ''))),
    [mw14Fixtures]
  );

  const focus = selectedPl;
  const focusVisual = focus ? resolveFixtureVisual(focus) : null;

  return (
    <div className="page-shell mobile-dash">

      {/* TOMORROW first — kickoff clock for stadium timing */}
      <div className="panel camel-board" style={{ marginBottom: 12 }}>
        <div className="panel-head">
          <h2><span className="live-pulse">● TOMORROW</span> · DEC 19–20 · STADIUM KICKOFF (EAT)</h2>
          <span className="muted">{tomorrowFixtures.length} games · live countdown</span>
        </div>
        <div className="panel-body">
          <div className="camel-cards">
            {tomorrowFixtures.map((f) => {
              const start = f.starts_at ? Date.parse(f.starts_at) : NaN;
              const delta = start - now;
              let clock = f.starts_at ? fmtEat(f.starts_at) : 'TBC';
              let badge = 'UP';
              if (Number.isFinite(start)) {
                if (delta > 0) {
                  const h = Math.floor(delta / 3600000);
                  const m = Math.floor((delta % 3600000) / 60000);
                  const s = Math.floor((delta % 60000) / 1000);
                  clock = `In ${h}h ${m}m ${s}s`;
                  badge = 'SOON';
                } else if (delta > -2.5 * 3600000) {
                  clock = `LIVE ~${Math.floor(-delta / 60000)}'`;
                  badge = 'LIVE';
                } else {
                  badge = 'FT';
                }
              }
              return (
                <button
                  key={`tm-${f.id}`}
                  type="button"
                  className={`camel-card${selectedPl?.id === f.id ? ' is-active' : ''}${badge === 'LIVE' ? ' is-live' : ''}`}
                  onClick={() => {
                    setSelectedPl(f);
                    onFocusFixture?.(f);
                    playFixture(f.id, f.home_team, f.away_team);
                  }}
                >
                  <div className="camel-card__top">
                    <span className="camel-card__badge">{badge}</span>
                    <span className="camel-card__time">{clock}</span>
                  </div>
                  <div className="camel-card__teams">
                    <span>{f.home_team}</span>
                    <strong>vs</strong>
                    <span>{f.away_team}</span>
                  </div>
                  <div className="camel-card__foot">Tap → stage · zero-lag HLS edge</div>
                </button>
              );
            })}
          </div>
          <header className="camel-section__head" style={{ marginTop: 16 }}>
            <h3>★ RECENT · DEC 12–13–14 · HIGHLIGHTS</h3>
            <span>{recentDec1214.length} games</span>
          </header>
          <div className="camel-cards">
            {recentDec1214.map((f) => (
              <button
                key={`top-${f.id}`}
                type="button"
                className={`camel-card${selectedPl?.id === f.id ? ' is-active' : ''}`}
                onClick={() => {
                  setSelectedPl(f);
                  onFocusFixture?.(f);
                  playFixture(f.id, f.home_team, f.away_team);
                }}
              >
                <div className="camel-card__top">
                  <span className="camel-card__badge">FT</span>
                  <span className="camel-card__time">{f.starts_at ? fmtEat(f.starts_at) : ''}</span>
                </div>
                <div className="camel-card__teams">
                  <span>{f.home_team}</span>
                  <strong>{f.home_score ?? 0} – {f.away_score ?? 0}</strong>
                  <span>{f.away_team}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>


      {/* ONE Live TV stage */}
      <LiveStreams
        events={events}
        media={media}
        userRole={user?.role}
        externalStageUrl={stageUrl}
        externalStageTitle={stageTitle}
        externalTransmission={boardTransmission}
        externalStageTicket={stageTicket}
        externalRequestFill
      />

      {/* Compact live status strip — no middle highlight cards */}
      <div className="panel" style={{ marginTop: 12 }}>
        <div className="panel-head">
          <h2>
            <span className="live-pulse">SOCCER LIVE</span>
          </h2>
          <span className="muted" style={{ fontVariantNumeric: 'tabular-nums' }}>
            Ethiopia {fmtEatTime(now)} · UTC {new Date(now).toISOString().slice(11, 19)}
          </span>
        </div>
        <div className="panel-body">
          <div className="grid-3">
            <div className="soft-card">
              <h3>Live fixtures now</h3>
              <p>{liveNow.length || pl?.live?.length || 0} on air</p>
            </div>
            <div className="soft-card">
              <h3>Ethiopia (EAT)</h3>
              <p style={{ fontVariantNumeric: 'tabular-nums' }}>{fmtEatTime(now)}</p>
            </div>
            <div className="soft-card">
              <h3>World · UTC</h3>
              <p style={{ fontVariantNumeric: 'tabular-nums' }}>
                {new Date(now).toISOString().replace('T', ' ').slice(0, 19)} UTC
              </p>
            </div>
          </div>
          <p className="muted" style={{ marginTop: 10, fontSize: 12 }}>
            Main stage above plays <strong>LIVE</strong> HLS channels. Use the channel list beside the player to switch feeds. MW14 MediaMTX paths appear when the local encoder is running.
          </p>
        </div>
      </div>

      <div className="grid-2">
        <div>
          <div className="hero" style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <h1>Premier League, La Liga &amp; Top Leagues · Live</h1>
                <p>
                  Schedule and results board. Select a Matchweek 14 result above to play its
                  LIVE stream on the stage (HLS · works when encoder or public live feed is up).
                </p>
              </div>
              <button type="button" className="ghost" onClick={() => void loadPl()} disabled={busy}>
                {busy ? 'Refreshing…' : 'Refresh now'}
              </button>
            </div>
            <div className="filter-chips" style={{ marginTop: 12 }}>
              {(
                [
                  ['ALL', 'All Leagues'],
                  ['PL', 'Premier League'],
                  ['LALIGA', 'La Liga'],
                  ['SERIEA', 'Serie A'],
                  ['BUNDESLIGA', 'Bundesliga'],
                  ['LIGUE1', 'Ligue 1'],
                  ['UCL', 'Champions League'],
                ] as const
              ).map(([code, name]) => (
                <button
                  key={code}
                  type="button"
                  className={`filter-chip${leagueFilter === code ? ' active' : ''}`}
                  onClick={() => {
                    setSelectedPl(null);
                    setLeagueFilter(code);
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
            <div className="kpi-grid" style={{ marginTop: 16, marginBottom: 0 }}>
              <div className="kpi">
                <div className="label">Ethiopia time</div>
                <div className="value" style={{ fontSize: '1.05rem' }}>
                  {fmtEatTime(now)}
                </div>
              </div>
              <div className="kpi">
                <div className="label">Live now</div>
                <div className="value">{liveNow.length || pl?.counts?.live || 0}</div>
              </div>
              <div className="kpi">
                <div className="label">Upcoming</div>
                <div className="value">{upcoming.length || pl?.counts?.scheduled || 0}</div>
              </div>
              <div className="kpi">
                <div className="label">UTC</div>
                <div className="value" style={{ fontSize: '1.05rem' }}>
                  {new Date(now).toISOString().slice(11, 19)}
                </div>
              </div>
            </div>
          </div>

          <div className="panel has-media-bg">
            {focus && focusVisual ? (
              <ResourceBackdrop
                variant="card"
                image={focusVisual.image}
                video={focusVisual.video}
                crestLeft={focus.home_logo}
                crestRight={focus.away_logo}
                primaryColor={focusVisual.primaryColor}
                secondaryColor={focusVisual.secondaryColor}
              />
            ) : null}
            <div className="panel-head">
              <h2>
                {focus ? (
                  <span className={focus.status === 'Live' ? 'live-pulse' : undefined}>
                    {focus.home_team} vs {focus.away_team}
                  </span>
                ) : (
                  'Match focus'
                )}
              </h2>
              {focus ? <StatusBadge status={focus.status} /> : null}
            </div>
            <div className="panel-body">
              {plError ? <div className="error">{plError}</div> : null}
              {focus ? (
                <>
                  <div
                    className="row"
                    style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}
                  >
                    <div>
                      <div className="score">
                        {focus.home_score ?? '–'} — {focus.away_score ?? '–'}
                      </div>
                      <div className="muted" style={{ marginTop: 4 }}>
                        {focus.status_detail} · {focus.venue}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }} className="muted">
                      <div>{fmtEat(focus.starts_at)}</div>
                      <div className="muted">
                        Venue {localInZone(focus.starts_at, focus.timezone || 'Europe/London')}
                      </div>
                    </div>
                  </div>
                  <OddsBlock odds={focus.odds} />
                  <button
                    type="button"
                    className="primary"
                    style={{ marginTop: 12 }}
                    onClick={() =>
                      playFixture(
                        focus.id,
                        focus.home_team,
                        focus.away_team,
                        `${focus.home_team} vs ${focus.away_team}`
                      )
                    }
                  >
                    Play this match in Live TV
                  </button>
                </>
              ) : (
                <p className="muted">{busy ? 'Loading…' : 'No fixture selected.'}</p>
              )}
            </div>
          </div>
        </div>


        <div className="panel camel-board">
          <div className="panel-head">
            <h2>
              <span className="live-pulse">MATCHES</span> · Live · This week · Last week
            </h2>
            <span className="muted" style={{ fontVariantNumeric: 'tabular-nums' }}>
              EAT {fmtEatTime(now)}
            </span>
          </div>
          <div className="panel-body camel-board__body">

            {/* NOW PLAYING strip */}
            <section className="camel-section">
              <header className="camel-section__head">
                <h3>● NOW PLAYING</h3>
                <span>{selectedPl ? `${selectedPl.home_team} vs ${selectedPl.away_team}` : 'Pick a match below'}</span>
              </header>
              {selectedPl ? (
                <button
                  type="button"
                  className="camel-card is-active is-live"
                  onClick={() =>
                    playFixture(selectedPl.id, selectedPl.home_team, selectedPl.away_team)
                  }
                >
                  <div className="camel-card__top">
                    <span className="camel-card__badge">NOW</span>
                    <span className="camel-card__time">
                      {selectedPl.starts_at ? fmtEat(selectedPl.starts_at) : ''}
                    </span>
                  </div>
                  <div className="camel-card__teams">
                    <span>{selectedPl.home_team}</span>
                    <strong>
                      {selectedPl.status === 'Finished'
                        ? `${selectedPl.home_score ?? 0} – ${selectedPl.away_score ?? 0}`
                        : 'vs'}
                    </strong>
                    <span>{selectedPl.away_team}</span>
                  </div>
                  <div className="camel-card__foot">Full screen stage · tap to play</div>
                </button>
              ) : (
                <p className="muted">Select any fixture — it plays on the main stage.</p>
              )}
            </section>

            <section className="camel-section">
              <header className="camel-section__head">
                <h3>RECENT · DEC 12–13–14 · ALL PL</h3>
                <span>{recentDec1214.length} games</span>
              </header>
              <div className="camel-cards">
                {recentDec1214.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`camel-card${selectedPl?.id === f.id ? ' is-active' : ''}`}
                    onClick={() => {
                      setSelectedPl(f);
                      onFocusFixture?.(f);
                      playFixture(f.id, f.home_team, f.away_team);
                    }}
                  >
                    <div className="camel-card__top">
                      <span className="camel-card__badge">FT</span>
                      <span className="camel-card__time">{f.starts_at ? fmtEat(f.starts_at) : ''}</span>
                    </div>
                    <div className="camel-card__teams">
                      <span>{f.home_team}</span>
                      <strong>
                        {f.home_score ?? 0} – {f.away_score ?? 0}
                      </strong>
                      <span>{f.away_team}</span>
                    </div>
                    <div className="camel-card__foot">{f.id} · Full screen</div>
                  </button>
                ))}
                {!recentDec1214.length ? <p className="muted">No Dec 12–14 fixtures in data.</p> : null}
              </div>
            </section>

            <section className="camel-section">
              <header className="camel-section__head">
                <h3>TOMORROW · DEC 19–20 · UPCOMING</h3>
                <span>{tomorrowFixtures.length} games</span>
              </header>
              <div className="camel-cards">
                {tomorrowFixtures.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`camel-card${selectedPl?.id === f.id ? ' is-active' : ''}`}
                    onClick={() => {
                      setSelectedPl(f);
                      onFocusFixture?.(f);
                      playFixture(f.id, f.home_team, f.away_team);
                    }}
                  >
                    <div className="camel-card__top">
                      <span className="camel-card__badge">UPCOMING</span>
                      <span className="camel-card__time">{f.starts_at ? fmtEat(f.starts_at) : ''}</span>
                    </div>
                    <div className="camel-card__teams">
                      <span>{f.home_team}</span>
                      <strong>vs</strong>
                      <span>{f.away_team}</span>
                    </div>
                    <div className="camel-card__foot">Tomorrow slate · Full screen</div>
                  </button>
                ))}
              </div>
            </section>

            <section className="camel-section">
              <header className="camel-section__head">
                <h3>FULL FIXTURES · ALL PL IN DATA</h3>
                <span>{mw14Fixtures.length} total</span>
              </header>
              <div className="camel-cards">
                {[...mw14Fixtures]
                  .sort((a, b) => String(a.starts_at || '').localeCompare(String(b.starts_at || '')))
                  .map((f) => (
                    <button
                      key={`all-${f.id}`}
                      type="button"
                      className={`camel-card${selectedPl?.id === f.id ? ' is-active' : ''}`}
                      onClick={() => {
                        setSelectedPl(f);
                        onFocusFixture?.(f);
                        playFixture(f.id, f.home_team, f.away_team);
                      }}
                    >
                      <div className="camel-card__top">
                        <span className="camel-card__badge">
                          {f.status === 'Live' ? 'LIVE' : f.status === 'Scheduled' ? 'UP' : 'FT'}
                        </span>
                        <span className="camel-card__time">{f.starts_at ? fmtEat(f.starts_at) : ''}</span>
                      </div>
                      <div className="camel-card__teams">
                        <span>{f.home_team}</span>
                        <strong>
                          {f.status === 'Finished'
                            ? `${f.home_score ?? 0} – ${f.away_score ?? 0}`
                            : 'vs'}
                        </strong>
                        <span>{f.away_team}</span>
                      </div>
                      <div className="camel-card__foot">{f.id}</div>
                    </button>
                  ))}
              </div>
            </section>

          </div>
        </div>

      </div>
    </div>
  );
}

export default LivePage;
