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

      {/* Single Live TV screen */}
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
    </div>
  );
}

export default LivePage;
