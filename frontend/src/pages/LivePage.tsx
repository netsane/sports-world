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
  'https://stream.mux.com/v69RSHhFelSm4701snP22dYz2jICy4E4FUyk02rW4gxRM.m3u8';

function isLocalEncoderUrl(url?: string | null): boolean {
  if (!url) return false;
  return /localhost|127\.0\.0\.1|:8888|:8554|:8889/i.test(url);
}

/**
 * Prefer a playable source for the fixture.
 * Skip dead local MediaMTX paths (they cause 403/CORS in the browser).
 * Fall back to YouTube highlight, then always-on public live HLS.
 */
/** Live/scheduled → live HLS. Finished → match highlight if any, else live. */
function playUrlForFixture(fixtureId?: string, _home?: string, _away?: string): string {
  const stream = WEEKEND_STREAMS.find((s) => s.fixture_id === fixtureId || s.stream_key === fixtureId);
  const fix = WEEKEND_FIXTURES.find((f) => f.id === fixtureId);
  if (fix?.status === 'live' || fix?.status === 'scheduled' || fix?.status === 'live') {
    if (stream?.stream_url && !isLocalEncoderUrl(stream.stream_url)) return stream.stream_url;
    return ALWAYS_ON_LIVE;
  }
  if (stream?.highlight_url && !isLocalEncoderUrl(stream.highlight_url)) return stream.highlight_url;
  if (stream?.stream_url && !isLocalEncoderUrl(stream.stream_url)) return stream.stream_url;
  return ALWAYS_ON_LIVE;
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
      setStageTitle(`SOCCER · ${home} vs ${away}`);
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

  const focus = selectedPl;
  const focusVisual = focus ? resolveFixtureVisual(focus) : null;

  return (
    <div className="page-shell mobile-dash">
      {/* ONE Live TV stage — no repeated MW14 cards here */}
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

        <div className="panel">
          <div className="panel-head">
            <h2>
              <span className="live-pulse">Now &amp; Upcoming</span> · Streaming board
            </h2>
            <span className="muted" style={{ fontVariantNumeric: 'tabular-nums' }}>
              Ethiopia {fmtEatTime(now)} · World UTC {new Date(now).toISOString().slice(11, 19)}
            </span>
          </div>
          <div className="panel-body">
            {pl?.message ? <p className="muted">{pl.message}</p> : null}

            <h3 style={{ margin: '0 0 8px', fontSize: 13, color: '#0c4a6e' }}>
              LIVE now · this weekend
            </h3>
            <div className="match-list">
              {liveNow.map((f) => {
                const vis = resolveFixtureVisual(f);
                const active = selectedPl?.id === f.id;
                return (
                  <div
                    key={f.id}
                    className={`match-card has-media-bg${active ? ' active' : ''}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setSelectedPl(f);
                      onFocusFixture?.(f);
                      playFixture(f.id, f.home_team, f.away_team, `${f.home_team} vs ${f.away_team}`);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        setSelectedPl(f);
                        onFocusFixture?.(f);
                        playFixture(f.id, f.home_team, f.away_team);
                      }
                    }}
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
                      <div>
                        <div className="teams">
                          {f.home_short || f.home_team} vs {f.away_short || f.away_team}
                        </div>
                        <div className="meta">
                          <span className="live-pulse">LIVE</span> · {f.league}
                          {f.starts_at ? ` · kicked ${fmtEat(f.starts_at)}` : ''}
                        </div>
                      </div>
                      <div className="score" style={{ fontSize: '1.25rem' }}>
                        {f.home_score ?? '–'}–{f.away_score ?? '–'}
                      </div>
                    </div>
                  </div>
                );
              })}
              {!liveNow.length && !busy ? (
                <p className="muted">No matches live right now · {fmtEatTime(now)}</p>
              ) : null}
            </div>

            <h3 style={{ margin: '16px 0 8px', fontSize: 13, color: '#0c4a6e' }}>
              Upcoming · this weekend · EAT
            </h3>
            <div className="match-list">
              {upcoming.map((f) => {
                const vis = resolveFixtureVisual(f);
                const active = selectedPl?.id === f.id;
                return (
                  <div
                    key={f.id}
                    className={`match-card has-media-bg${active ? ' active' : ''}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setSelectedPl(f);
                      onFocusFixture?.(f);
                      playFixture(f.id, f.home_team, f.away_team, `${f.home_team} vs ${f.away_team}`);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        setSelectedPl(f);
                        onFocusFixture?.(f);
                        playFixture(f.id, f.home_team, f.away_team);
                      }
                    }}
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
                      <div>
                        <div className="teams">
                          {f.home_short || f.home_team} vs {f.away_short || f.away_team}
                        </div>
                        <div className="meta">
                          {f.league} · kickoff {f.starts_at ? fmtEat(f.starts_at) : 'TBC'}
                        </div>
                      </div>
                      <div className="score muted" style={{ fontSize: '0.95rem' }}>
                        vs
                      </div>
                    </div>
                  </div>
                );
              })}
              {!upcoming.length && !busy ? (
                <p className="muted">No upcoming fixtures in this filter.</p>
              ) : null}
            </div>

            <h3 style={{ margin: '16px 0 8px', fontSize: 13, color: '#0c4a6e' }}>
              Last week results · MW14
            </h3>
            <div className="match-list">
              {mw14Fixtures
                .filter((f) => f.status === 'Finished')
                .map((f) => (
                  <div
                    key={`lw-${f.id}`}
                    className={`match-card${selectedPl?.id === f.id ? ' active' : ''}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setSelectedPl(f);
                      onFocusFixture?.(f);
                      playFixture(f.id, f.home_team, f.away_team, `${f.home_team} vs ${f.away_team}`);
                    }}
                  >
                    <div className="row">
                      <div>
                        <div className="teams">
                          {f.home_team} {f.home_score ?? '–'}–{f.away_score ?? '–'} {f.away_team}
                        </div>
                        <div className="meta">
                          FT · {f.league}
                          {f.starts_at ? ` · ${fmtEat(f.starts_at)}` : ''}
                        </div>
                      </div>
                      <div className="score" style={{ fontSize: '1.1rem' }}>
                        {f.home_score ?? '–'}–{f.away_score ?? '–'}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LivePage;
