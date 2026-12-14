import React, { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { useClock } from '../hooks/useClock';
import { transmissionTimingLabel, msUntil, formatCountdown, rollKickoffToUpcoming } from '../lib/format';
import { PlayerFrame } from './PlayerFrame';
import type { MediaItem, SportEvent } from '../types';
import { WEEKEND_FIXTURES, WEEKEND_STREAMS } from '../data/weekendSoccerData';

type Stream = {
  id: string;
  title: string;
  description?: string;
  source_type: 'camera' | 'rtsp' | 'external';
  playback_url: string;
  publish_url?: string | null;
  event_id?: string | null;
  is_active: boolean;
  created_at: string;
};

/** Continuous LIVE HLS (low-latency capable). First = NOW PLAYING. */
const FALLBACK_FAST_STREAMS: Stream[] = [
  {
    id: 'live-mux-ll',
    title: 'SOCCER · NOW PLAYING',
    description: 'Mux LL-HLS continuous live (live=1).',
    source_type: 'external',
    playback_url: 'https://stream.mux.com/v69RSHhFelSm4701snP22dYz2jICy4E4FUyk02rW4gxRM.m3u8',
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'live-wowza-edge',
    title: 'SOCCER LIVE · Edge B',
    description: 'Continuous live media-sequence stream.',
    source_type: 'external',
    playback_url: 'https://playertest.longtailvideo.com/adaptive/wowzaid3/playlist.m3u8',
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'live-mux-test',
    title: 'SOCCER LIVE · Standby C',
    description: 'Mux multi-bitrate standby.',
    source_type: 'external',
    playback_url: 'https://test-streams.mux.dev/test_001/stream.m3u8',
    is_active: true,
    created_at: new Date().toISOString(),
  },
];

/** Dead local encoder / unusable playback URLs */
function isBad(url?: string | null): boolean {
  if (!url || !String(url).trim()) return true;
  return /localhost|127\.0\.0\.1|:8888|:8554|:8889/i.test(String(url));
}





/** Soccer-only archive eras (2002 → present). Plays known soccer highlight URLs. */
const SOCCER_ARCHIVE_2002: {
  id: string;
  year: string;
  title: string;
  match: string;
  note: string;
  playUrl: string;
}[] = [
  { id: 'sa-2002', year: '2002', title: 'World Cup final', match: 'Brazil vs Germany', note: 'Yokohama · Ronaldo double.', playUrl: 'https://www.youtube.com/watch?v=rnMOttMTmdw' },
  { id: 'sa-2003', year: '2003', title: 'Champions League nights', match: 'AC Milan · European campaign', note: 'Early-2000s continental peak.', playUrl: 'https://www.youtube.com/watch?v=AxuvzuP3k_E' },
  { id: 'sa-2004', year: '2004', title: 'Invincibles', match: 'Arsenal · Unbeaten Premier League', note: '38-game unbeaten season.', playUrl: 'https://www.youtube.com/watch?v=TcUFYtRaqjU' },
  { id: 'sa-2005', year: '2005', title: 'Istanbul', match: 'Liverpool vs AC Milan', note: 'Champions League final comeback.', playUrl: 'https://www.youtube.com/watch?v=lhodVnPYiNM' },
  { id: 'sa-2006', year: '2006', title: 'World Cup drama', match: 'Italy vs France', note: 'Berlin final.', playUrl: 'https://www.youtube.com/watch?v=iQ2QuljtRi8' },
  { id: 'sa-2008', year: '2008', title: 'Moscow rain', match: 'Manchester United vs Chelsea', note: 'CL final shootout.', playUrl: 'https://www.youtube.com/watch?v=NQlZ2ADavLQ' },
  { id: 'sa-2009', year: '2009', title: 'Sextuple year', match: 'FC Barcelona', note: 'Six-trophy calendar.', playUrl: 'https://www.youtube.com/watch?v=7YsiJuINmYc' },
  { id: 'sa-2010', year: '2010', title: 'World Cup South Africa', match: 'Spain vs Netherlands', note: 'Iniesta winner.', playUrl: 'https://www.youtube.com/watch?v=2GB_zbDeDew' },
  { id: 'sa-2012', year: '2012', title: 'Aguerooooo', match: 'Manchester City vs QPR', note: 'Premier League title stoppage time.', playUrl: 'https://www.youtube.com/watch?v=15EVGqfmdN0' },
  { id: 'sa-2014', year: '2014', title: 'World Cup Brazil', match: 'Germany vs Argentina', note: 'Götze final.', playUrl: 'https://www.youtube.com/watch?v=rnMOttMTmdw' },
  { id: 'sa-2016', year: '2016', title: 'Leicester title', match: 'Leicester City', note: 'Premier League miracle season.', playUrl: 'https://www.youtube.com/watch?v=AxuvzuP3k_E' },
  { id: 'sa-2018', year: '2018', title: 'World Cup Russia', match: 'France vs Croatia', note: 'Moscow final.', playUrl: 'https://www.youtube.com/watch?v=TcUFYtRaqjU' },
  { id: 'sa-2019', year: '2019', title: 'Anfield night', match: 'Liverpool vs Barcelona', note: 'CL semi 4-0 comeback.', playUrl: 'https://www.youtube.com/watch?v=lhodVnPYiNM' },
  { id: 'sa-2020', year: '2020', title: 'Premier League champions', match: 'Liverpool FC', note: 'First league title in 30 years.', playUrl: 'https://www.youtube.com/watch?v=iQ2QuljtRi8' },
  { id: 'sa-2021', year: '2021', title: 'Champions League final', match: 'Chelsea vs Manchester City', note: 'Porto final.', playUrl: 'https://www.youtube.com/watch?v=NQlZ2ADavLQ' },
  { id: 'sa-2022', year: '2022', title: 'World Cup Qatar', match: 'Argentina vs France', note: 'Lusail classic final.', playUrl: 'https://www.youtube.com/watch?v=7YsiJuINmYc' },
  { id: 'sa-2023', year: '2023', title: 'Istanbul again', match: 'Manchester City vs Inter', note: 'City first CL title.', playUrl: 'https://www.youtube.com/watch?v=2GB_zbDeDew' },
  { id: 'sa-2024', year: '2024', title: 'European season', match: 'Premier League & UCL', note: 'Modern era soccer archive.', playUrl: 'https://www.youtube.com/watch?v=15EVGqfmdN0' },
  { id: 'sa-2025', year: '2025', title: 'Season review', match: 'Top-five leagues', note: '2024–25 soccer archive.', playUrl: 'https://www.youtube.com/watch?v=rnMOttMTmdw' },
  { id: 'sa-2026', year: '2026', title: 'This season', match: 'Premier League MW14–15', note: 'Current season soccer plays.', playUrl: 'https://www.youtube.com/watch?v=AxuvzuP3k_E' },
];


type StageChannel = {
  id: string;
  title: string;
  url: string;
  kind: 'now' | 'live' | 'kickoff' | 'archive' | 'fixture';
  section?: 'live_now' | 'this_week' | 'last_week' | 'archive' | 'kickoffs';
  kickoffEat?: string;
  fixtureLabel?: string;
};

/**
 * Basic live streaming playlist (no past highlights on air):
 *  CH1  Now Playing  — primary live feed
 *  CH2+ Live channels — standby live HLS
 *  Last Kickoff board — current EAT kickoff schedule overlay
 */
function buildStageSequence(nowMs = Date.now()): StageChannel[] {
  try {
    const liveUrl = FALLBACK_FAST_STREAMS[0]?.playback_url || '';
    const nowCh: StageChannel = {
      id: 'soccer-now',
      title: 'SOCCER · NOW PLAYING',
      url: liveUrl,
      kind: 'now',
      section: 'live_now',
    };

    const standby: StageChannel[] = (FALLBACK_FAST_STREAMS || []).slice(1).map((s) => ({
      id: s.id,
      title: `SOCCER LIVE · ${s.title}`,
      url: s.playback_url,
      kind: 'live' as const,
      section: 'live_now' as const,
    }));

    const toChannel = (f: (typeof WEEKEND_FIXTURES)[0], section: 'this_week' | 'last_week'): StageChannel => {
      const stream = WEEKEND_STREAMS.find((s) => s.fixture_id === f.id || s.stream_key === f.stream_key);
      const isLiveOrUp = f.status === 'live' || f.status === 'scheduled';
      let url =
        (isLiveOrUp
          ? stream?.stream_url || liveUrl
          : stream?.highlight_url || stream?.stream_url || liveUrl) || liveUrl;
      if (/localhost|127\.0\.0\.1|:8888/i.test(url)) url = liveUrl;
      const label =
        f.status === 'done'
          ? `${f.home_team} ${f.home_score}-${f.away_score} ${f.away_team}`
          : `${f.home_team} vs ${f.away_team}`;
      const statusBit =
        f.status === 'live' ? 'LIVE' : f.status === 'scheduled' ? 'UPCOMING' : 'FT';
      return {
        id: `fx-${f.id}`,
        title: `${statusBit} · ${label}`,
        url,
        kind: 'fixture',
        section,
        kickoffEat: f.kickoff_eat,
        fixtureLabel: label,
      };
    };

    const thisWeek = WEEKEND_FIXTURES.filter(
      (f) => f.window === 'this_weekend' || String(f.event_week || '').startsWith('15')
    )
      .sort((a, b) => String(a.kickoff_eat).localeCompare(String(b.kickoff_eat)))
      .map((f) => toChannel(f, 'this_week'));

    const lastWeek = WEEKEND_FIXTURES.filter(
      (f) =>
        f.window === 'last_week' ||
        String(f.event_week || '').startsWith('14') ||
        (f.status === 'done' && !String(f.event_week || '').startsWith('15'))
    )
      .sort((a, b) => String(a.kickoff_eat).localeCompare(String(b.kickoff_eat)))
      .map((f) => toChannel(f, 'last_week'));

    // Deduplicate by id (done MW15 shouldn't appear in both)
    const seen = new Set<string>();
    const uniq = (list: StageChannel[]) =>
      list.filter((c) => {
        if (seen.has(c.id)) return false;
        seen.add(c.id);
        return true;
      });

    const archives: StageChannel[] = SOCCER_ARCHIVE_2002.map((a) => ({
      id: a.id,
      title: `SOCCER ${a.year} · ${a.title}`,
      url: a.playUrl,
      kind: 'archive' as const,
      section: 'archive' as const,
      fixtureLabel: a.match,
    }));

    const kickoff: StageChannel = {
      id: 'kickoff-board',
      title: 'SOCCER · All kickoffs (EAT)',
      url: liveUrl,
      kind: 'kickoff',
      section: 'kickoffs',
      kickoffEat: thisWeek.find((c) => c.kickoffEat)?.kickoffEat,
    };

    // Camel-style order: Live now → This week → Last week → Archive → Kickoffs
    return [nowCh, ...standby, ...uniq(thisWeek), ...uniq(lastWeek), ...archives, kickoff];
  } catch {
    const url = FALLBACK_FAST_STREAMS[0]?.playback_url || '';
    return [{ id: 'now', title: 'SOCCER · NOW PLAYING', url, kind: 'now', section: 'live_now' }];
  }
}


type Props = {
  events: SportEvent[];
  media: MediaItem[];
  userRole?: string;
  /** Optional controlled stage from LivePage (Now & Upcoming board) */
  externalStageUrl?: string;
  externalStageTitle?: string;
  /** Fixture selected on Now & Upcoming — shown in TRANSMITTING RIGHT NOW */
  externalTransmission?: {
    id: string;
    home: string;
    away: string;
    kickoffEat?: string;
    status?: string;
    league?: string;
  } | null;
  /** Bumps on every board/history selection so the stage player remounts */
  externalStageTicket?: number;
  /** Open full-screen stage when parent selects a fixture */
  externalRequestFill?: boolean;
};
const canOperate = (role = '') =>
  ['admin', 'administrator', 'editor', 'operator'].includes(role.toLowerCase());

function formatElapsed(createdAt: string, nowMs: number): string {
  const started = new Date(createdAt).getTime();
  if (!Number.isFinite(started) || started <= 0) return '00:00:00';
  const diffSec = Math.max(0, Math.floor((nowMs - started) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

export function LiveStreams({
  events,
  media,
  userRole,
  externalStageUrl,
  externalStageTitle,
  externalTransmission,
  externalStageTicket = 0,
  externalRequestFill = false,
}: Props) {
  const now = useClock(1000);
  const [streams, setStreams] = useState<Stream[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [sourceType, setSourceType] = useState<'camera' | 'rtsp' | 'external'>('external');
  const [sourceUrl, setSourceUrl] = useState('');
  const [eventId, setEventId] = useState('');
  const [busy, setBusy] = useState(false);
  const [publishingId, setPublishingId] = useState('');
  const [cameraError, setCameraError] = useState('');
  const minuteBucket = Math.floor(now / 60000);
  const sequence = React.useMemo(() => buildStageSequence(now), [minuteBucket]);
  const currentKickoffs = React.useMemo(() => {
    // Last week: keep real kickoff times. This weekend: live schedule as stored.
    return [...WEEKEND_FIXTURES].sort((a, b) =>
      String(a.kickoff_eat).localeCompare(String(b.kickoff_eat))
    );
  }, [minuteBucket]);
  const failGuard = useRef(0);
  const [channelIndex, setChannelIndex] = useState(0);
  const [stageFill, setStageFill] = useState(false);
  useEffect(() => {
    document.body.classList.toggle('stage-fill-lock', stageFill);
    document.documentElement.classList.toggle('stage-fill-lock', stageFill);
    return () => {
      document.body.classList.remove('stage-fill-lock');
      document.documentElement.classList.remove('stage-fill-lock');
    };
  }, [stageFill]);
  const [stageUrl, setStageUrl] = useState(
    () => FALLBACK_FAST_STREAMS[0]?.playback_url || ''
  );
  const [stageTitle, setStageTitle] = useState(
    () => FALLBACK_FAST_STREAMS[0]?.title || 'NOW PLAYING'
  );

  // Board selection (Now & Upcoming) → stage + TRANSMITTING panel
  useEffect(() => {
    if (!externalStageTicket && !externalStageUrl && !externalTransmission) return;
    const url = (externalStageUrl && externalStageUrl.trim()) || FALLBACK_FAST_STREAMS[0]?.playback_url || '';
    const title = externalTransmission
      ? `SOCCER · ${externalTransmission.home} vs ${externalTransmission.away}`
      : externalStageTitle || 'SOCCER · NOW PLAYING';
    if (url) {
      setStageUrl(url);
      setStageTitle(title);
      setChannelIndex(0);
    }
    if (externalRequestFill) setStageFill(true);
    window.requestAnimationFrame(() => {
      document.getElementById('live-tv-stage-anchor')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }, [externalStageTicket, externalStageUrl, externalStageTitle, externalTransmission, externalRequestFill]);


  const videoRef = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const sessionUrlRef = useRef<string | null>(null);
  const operator = canOperate(userRole);

  const load = useCallback(async () => {
    try {
      const result = await api<{ streams: Stream[] }>('/streams');
      const apiStreams = result.streams || [];
      // API + fallback only — MW14 highlights are selected in the hero list (no duplicate cards)
      const byId = new Map<string, Stream>();
      for (const s of [...apiStreams, ...FALLBACK_FAST_STREAMS]) {
        if (!byId.has(s.id)) byId.set(s.id, s);
      }
      const list = Array.from(byId.values());
      setStreams(list);
      setError('');
      // Never interrupt an active stage URL on refresh poll
      setStageUrl((prev) => {
        if (prev && prev.trim() && !isBad(prev)) return prev;
        return FALLBACK_FAST_STREAMS[0]?.playback_url || list[0]?.playback_url || prev;
      });
      setStageTitle((prev) => {
        if (prev && prev.trim() && prev !== 'Live TV · On air') return prev;
        return FALLBACK_FAST_STREAMS[0]?.title || list[0]?.title || prev;
      });
    } catch (e) {
      setStreams([...FALLBACK_FAST_STREAMS]);
      setError('');
      setStageUrl((prev) => prev && prev.trim() ? prev : (FALLBACK_FAST_STREAMS[0]?.playback_url || ''));
      setStageTitle((prev) => prev && prev.trim() ? prev : (FALLBACK_FAST_STREAMS[0]?.title || 'NOW PLAYING'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const t = window.setInterval(() => void load(), 60_000);
    return () => window.clearInterval(t);
  }, [load]);

  const stopCamera = useCallback(async () => {
    if (pcRef.current) {
      pcRef.current.getSenders().forEach((s) => s.track?.stop());
      pcRef.current.close();
      pcRef.current = null;
    }
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    if (sessionUrlRef.current) {
      try {
        await fetch(sessionUrlRef.current, { method: 'DELETE' });
      } catch {}
      sessionUrlRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setPublishingId('');
  }, []);

  useEffect(
    () => () => {
      pcRef.current?.close();
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
    },
    []
  );

  async function startCamera(stream: Stream) {
    setCameraError('');
    try {
      const local = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: true,
      });
      localStreamRef.current = local;
      if (videoRef.current) {
        videoRef.current.srcObject = local;
        await videoRef.current.play().catch(() => {});
      }
      const pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
      });
      pcRef.current = pc;
      local.getTracks().forEach((track) => pc.addTrack(track, local));
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await new Promise<void>((resolve) => {
        if (pc.iceGatheringState === 'complete') return resolve();
        const timer = window.setTimeout(() => resolve(), 5000);
        const check = () => {
          if (pc.iceGatheringState === 'complete') {
            window.clearTimeout(timer);
            pc.removeEventListener('icegatheringstatechange', check);
            resolve();
          }
        };
        pc.addEventListener('icegatheringstatechange', check);
      });
      const response = await fetch(stream.publish_url || '', {
        method: 'POST',
        headers: { 'Content-Type': 'application/sdp' },
        body: pc.localDescription?.sdp,
      });
      if (!response.ok) {
        throw new Error(
          `Broadcast handshake failed (${response.status}). Check MediaMTX and HTTPS/network settings.`
        );
      }
      const location = response.headers.get('Location');
      if (location) {
        sessionUrlRef.current = new URL(
          location,
          stream.publish_url || window.location.href
        ).toString();
      }
      await pc.setRemoteDescription({ type: 'answer', sdp: await response.text() });
      setPublishingId(stream.id);
    } catch (e) {
      await stopCamera();
      setCameraError(e instanceof Error ? e.message : 'Unable to start camera');
    }
  }

  async function createStream(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/streams', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description,
          source_type: sourceType,
          source_url: sourceUrl,
          event_id: eventId || null,
        }),
      });
      setTitle('');
      setDescription('');
      setSourceUrl('');
      setEventId('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create stream');
    } finally {
      setBusy(false);
    }
  }

  async function removeStream(id: string) {
    if (!window.confirm('Stop and remove this live channel?')) return;
    try {
      await api(`/streams/${id}`, { method: 'DELETE' });
      if (publishingId === id) await stopCamera();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not stop stream');
    }
  }

  const activeStreams = streams.filter((s) => s.is_active !== false);

  const selectChannel = (index: number, resetFails = true, fill = true) => {
    if (!sequence.length) return;
    const i = ((index % sequence.length) + sequence.length) % sequence.length;
    const ch = sequence[i];
    setChannelIndex(i);
    setStageUrl(ch.url);
    setStageTitle(ch.title);
    if (resetFails) failGuard.current = 0;
    if (fill) {
      setStageFill(true);
      window.requestAnimationFrame(() => {
        document.getElementById('live-tv-stage-anchor')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
  };

  const advanceChannel = (fromUrl?: string) => {
    if (!sequence.length) return;
    failGuard.current += 1;
    if (failGuard.current > sequence.length + 1) {
      failGuard.current = 0;
      selectChannel(0, true);
      return;
    }
    let i = sequence.findIndex((s) => s.url === (fromUrl || stageUrl));
    if (i < 0) i = channelIndex;
    selectChannel(i + 1, false);
  };

  const current = sequence[channelIndex] || sequence[0];


  return (
    <section className={`live-streams live-tv-shell${stageFill ? ' is-stage-fill' : ''}`}>
      {/* Cinematic Live TV hero stage */}
      <div className="live-tv-hero">
        <div className="live-tv-hero__glow" />
        <div className="live-tv-hero__body">
          <div className="live-tv-hero__title">
            <h2>Soccer Live · Match stage</h2>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <span className="live-tv-pill">On air</span>
              <span className="subsec-stream-pill">
                EAT {new Date(now).toLocaleTimeString('en-GB', { timeZone: 'Africa/Addis_Ababa', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })} · UTC {new Date(now).toISOString().slice(11, 19)}
              </span>
              <button className="ghost" type="button" onClick={() => void load()}>
                Refresh
              </button>
            </div>
          </div>
          {error && <div className="error">{error}</div>}
          {cameraError && <div className="error">{cameraError}</div>}
          <div className="live-tv-stage" id="live-tv-stage-anchor">
            <div className="seq-nav seq-nav--fs" style={{ gridColumn: '1 / -1', marginBottom: 4 }}>
              <button
                type="button"
                className={`seq-btn fs-toggle-btn${stageFill ? ' is-exit' : ' primary'}`}
                onClick={() => setStageFill((v) => !v)}
                aria-pressed={stageFill}
              >
                {stageFill ? '✕ Exit full screen' : '⛶ Full screen play'}
              </button>
            </div>
            <div className="live-tv-stage__player">
              <PlayerFrame
                key={`${stageUrl}::${channelIndex}::${externalStageTicket}`}
                src={stageUrl}
                title={stageTitle}
                autoPlay
                startTimeoutMs={10000}
                onFatalError={(u) => advanceChannel(u)}
                onEnded={() => advanceChannel()}
                onPlaying={() => { failGuard.current = 0; }}
              />
              {current?.kind === 'kickoff' ? (
                <div className="kickoff-overlay">
                  <div className="kickoff-overlay__badge">LIVE KICKOFF · EAT</div>
                  <div className="kickoff-overlay__time">
                    {currentKickoffs.map((f) => {
                      try {
                        const d = new Date(f.kickoff_eat);
                        const tstr = d.toLocaleString('en-GB', {
                          timeZone: 'Africa/Addis_Ababa',
                          weekday: 'short',
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                          hour12: false,
                        });
                        const ahead = msUntil(f.kickoff_eat, now);
                        return (
                          <div key={f.id} className="kickoff-row">
                            <span className="kickoff-match">{f.home_team} vs {f.away_team}</span>
                            <span className="kickoff-clock">
                              {tstr} EAT
                              <em className="kickoff-count">{ahead > 0 ? formatCountdown(ahead) : 'LIVE'}</em>
                            </span>
                          </div>
                        );
                      } catch {
                        return null;
                      }
                    })}
                  </div>
                </div>
              ) : null}
              {externalTransmission ? (
                <div className="now-playing-banner">
                  <span className="live-pulse">NOW PLAYING</span>
                  <strong>{externalTransmission.home} vs {externalTransmission.away}</strong>
                  <small>
                    {externalTransmission.kickoffEat
                      ? transmissionTimingLabel(externalTransmission.kickoffEat, now)
                      : 'Live feed'}
                  </small>
                </div>
              ) : null}
              {current?.kickoffEat ? (
                <div className="stage-chip">
                  {new Date(current.kickoffEat).toLocaleString('en-GB', {
                    timeZone: 'Africa/Addis_Ababa',
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false,
                  })} EAT · {transmissionTimingLabel(current.kickoffEat, now)}
                </div>
              ) : null}
            </div>
            <div className="live-tv-stage__list">
              <div className="muted seq-label">
                Soccer sequential · CH {channelIndex + 1}/{sequence.length}
                {current
                  ? ` · ${
                      current.kind === 'now'
                        ? 'NOW PLAYING'
                        : current.kind === 'kickoff'
                          ? 'KICKOFFS'
                          : current.kind === 'archive'
                            ? 'ARCHIVE'
                            : current.kind === 'fixture'
                              ? 'MATCH'
                              : 'LIVE'
                    }`
                  : ''}
              </div>
              <div className="seq-nav">
                <button type="button" className="ghost seq-btn" onClick={() => selectChannel(channelIndex - 1)}>
                  ◀ Prev
                </button>
                <button type="button" className="ghost seq-btn" onClick={() => selectChannel(channelIndex + 1)}>
                  Next ▶
                </button>
              </div>
              <div className="seq-picks seq-picks--sections">
                {(() => {
                  const sections: { key: string; title: string; filter: (c: StageChannel) => boolean }[] = [
                    { key: 'live_now', title: '● LIVE NOW', filter: (c) => c.section === 'live_now' },
                    { key: 'this_week', title: 'THIS WEEK · MW15', filter: (c) => c.section === 'this_week' },
                    { key: 'last_week', title: 'LAST WEEK · MW14', filter: (c) => c.section === 'last_week' },
                    { key: 'archive', title: 'ARCHIVE · 2002–PRESENT', filter: (c) => c.section === 'archive' },
                    { key: 'kickoffs', title: 'KICKOFF BOARD · EAT', filter: (c) => c.section === 'kickoffs' },
                  ];
                  return sections.map((sec) => {
                    const items = sequence
                      .map((ch, idx) => ({ ch, idx }))
                      .filter(({ ch }) => sec.filter(ch));
                    if (!items.length) return null;
                    return (
                      <div key={sec.key} className="seq-section">
                        <div className="seq-section__title">{sec.title}</div>
                        {items.map(({ ch, idx }) => (
                          <button
                            key={ch.id}
                            type="button"
                            className={`live-tv-pick${channelIndex === idx ? ' is-active' : ''}`}
                            onClick={() => selectChannel(idx)}
                          >
                            <strong>
                              CH{idx + 1} ·{' '}
                              {ch.kind === 'now'
                                ? 'SOCCER NOW'
                                : ch.kind === 'kickoff'
                                  ? 'KICKOFFS'
                                  : ch.kind === 'archive'
                                    ? 'ARCHIVE'
                                    : ch.kind === 'fixture'
                                      ? ch.title.split(' · ')[0]
                                      : 'SOCCER LIVE'}{' '}
                              · {ch.fixtureLabel || ch.title}
                            </strong>
                            <span>
                              {ch.kickoffEat
                                ? new Date(ch.kickoffEat).toLocaleString('en-GB', {
                                    timeZone: 'Africa/Addis_Ababa',
                                    weekday: 'short',
                                    day: '2-digit',
                                    month: 'short',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                    hour12: false,
                                  }) + ' EAT · full screen'
                                : 'Tap · full screen play'}
                            </span>
                          </button>
                        ))}
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="panel" id="transmitting-now">
        <div className="panel-head">
          <h2>
            <span className="live-pulse">TRANSMITTING RIGHT NOW</span> · Soccer Live Channels
          </h2>
          <span className="muted">Kickoffs · EAT</span>
        </div>
        <div className="panel-body">
          {externalTransmission ? (
            <div className="tx-selected soft-card" style={{ marginBottom: 12 }}>
              <div className="live-pulse" style={{ fontSize: 12, marginBottom: 4 }}>SELECTED FROM BOARD</div>
              <strong style={{ fontSize: '1.05rem' }}>
                {externalTransmission.home} vs {externalTransmission.away}
              </strong>
              <div className="muted" style={{ marginTop: 6, fontSize: 13 }}>
                {externalTransmission.league || 'Match'}
                {externalTransmission.status ? ` · ${externalTransmission.status}` : ''}
                {externalTransmission.kickoffEat
                  ? ` · Kickoff ${new Date(externalTransmission.kickoffEat).toLocaleString('en-GB', {
                      timeZone: 'Africa/Addis_Ababa',
                      weekday: 'short',
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: false,
                    })} EAT · ${transmissionTimingLabel(externalTransmission.kickoffEat, now)}`
                  : ''}
              </div>
              <button
                type="button"
                className="primary"
                style={{ marginTop: 10 }}
                onClick={() => {
                  if (externalStageUrl) {
                    setStageUrl(externalStageUrl);
                    setStageTitle(externalStageTitle || `${externalTransmission.home} vs ${externalTransmission.away}`);
                    document.getElementById('live-tv-stage-anchor')?.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
              >
                Play on Live TV stage
              </button>
            </div>
          ) : (
            <p className="muted" style={{ marginBottom: 12 }}>
              Tap a fixture on <strong>Now &amp; Upcoming</strong> below — it appears here with kickoff time and plays on the stage.
            </p>
          )}

          <h3 style={{ margin: '0 0 8px', fontSize: 13, color: '#0c4a6e' }}>
            This weekend &amp; last week · Kickoffs (EAT)
          </h3>
          <div className="match-list tx-kickoffs">
            {currentKickoffs.map((f) => {
              const active =
                externalTransmission?.id === f.id ||
                (externalTransmission?.home === f.home_team && externalTransmission?.away === f.away_team);
              let tstr = '—';
              try {
                tstr =
                  new Date(f.kickoff_eat).toLocaleString('en-GB', {
                    timeZone: 'Africa/Addis_Ababa',
                    weekday: 'short',
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false,
                  }) + ' EAT';
              } catch { /* ignore */ }
              // Always put selection on NOW PLAYING live feed — not past highlights
              const liveUrl = FALLBACK_FAST_STREAMS[0]?.playback_url || sequence[0]?.url || '';
              return (
                <div
                  key={f.id}
                  className={`match-card${active ? ' active' : ''}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    const stream = WEEKEND_STREAMS.find((s) => s.fixture_id === f.id || s.stream_key === f.stream_key);
                    const url =
                      f.status === 'done'
                        ? stream?.highlight_url || stream?.stream_url || liveUrl
                        : stream?.stream_url || liveUrl;
                    setStageUrl(url || liveUrl);
                    setStageTitle(`SOCCER · ${f.home_team} vs ${f.away_team}`);
                    setChannelIndex(0);
                    setStageFill(true);
                    window.requestAnimationFrame(() => {
                      document.getElementById('live-tv-stage-anchor')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      setStageUrl(liveUrl);
                      setStageTitle(`NOW PLAYING · ${f.home_team} vs ${f.away_team}`);
                      setChannelIndex(0);
                    }
                  }}
                >
                  <div className="row">
                    <div>
                      <div className="teams">
                        {f.home_team} vs {f.away_team}
                      </div>
                      <div className="meta">
                        <span className="live-pulse">KICKOFF</span> · {f.venue}
                      </div>
                    </div>
                    <div className="score tx-timing" style={{ fontSize: '0.9rem', color: '#0ea5e9', fontVariantNumeric: 'tabular-nums', textAlign: 'right' }}>
                      <div>{tstr}</div>
                      <div className="tx-countdown">{transmissionTimingLabel(f.kickoff_eat, now)}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {publishingId && (
            <div className="panel" style={{ marginTop: 16 }}>
              <div className="panel-head">
                <h2>Local camera preview · Broadcasting</h2>
              </div>
              <div className="panel-body">
                <video
                  ref={videoRef}
                  className="live-camera-preview"
                  muted
                  playsInline
                  autoPlay
                />
                <p className="muted">
                  Keep this browser tab open while broadcasting. Camera access requires HTTPS or localhost.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>


      <div className="panel" id="soccer-archive">
        <div className="panel-head">
          <h2>Soccer archive · 2002 – present</h2>
          <span className="muted">{SOCCER_ARCHIVE_2002.length} seasons · football only</span>
        </div>
        <div className="panel-body">
          <div className="live-stream-grid">
            {SOCCER_ARCHIVE_2002.map((a) => (
              <article
                key={a.id}
                className="soft-card"
                style={{ cursor: 'pointer' }}
                role="button"
                tabIndex={0}
                onClick={() => {
                  setStageTitle(`SOCCER ${a.year} · ${a.title}`);
                  setStageUrl(a.playUrl);
                  const idx = sequence.findIndex((s) => s.id === a.id);
                  if (idx >= 0) setChannelIndex(idx);
                  setStageFill(true);
                  window.requestAnimationFrame(() => {
                    document.getElementById('live-tv-stage-anchor')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    setStageTitle(`SOCCER ${a.year} · ${a.title}`);
                    setStageUrl(a.playUrl);
                  }
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <strong>
                    {a.year} · {a.title}
                  </strong>
                  <span className="badge">SOCCER</span>
                </div>
                <p style={{ marginTop: 6, fontSize: 13 }}>{a.match}</p>
                <p className="muted" style={{ marginTop: 4, fontSize: 12 }}>
                  {a.note}
                </p>
              </article>
            ))}
          </div>
        </div>
      </div>

      {operator && (
        <div className="panel">
          <div className="panel-head">
            <h2>Soccer broadcast · Add live channel</h2>
            <span className="badge">Operator</span>
          </div>
          <div className="panel-body">
            <form className="stream-form" onSubmit={createStream}>
              <label>
                Channel title
                <input
                  required
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Premier League / La Liga Feed 1"
                />
              </label>
              <label>
                Match / event
                <select value={eventId} onChange={(e) => setEventId(e.target.value)}>
                  <option value="">No linked event</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.home_team || ev.title} {ev.away_team ? `vs ${ev.away_team}` : ''}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Video source
                <select
                  value={sourceType}
                  onChange={(e) => setSourceType(e.target.value as typeof sourceType)}
                >
                  <option value="external">Soccer HLS / stream URL (.m3u8)</option>
                  <option value="camera">Pitch / stadium camera (WHIP)</option>
                  <option value="rtsp">Stadium IP camera (RTSP)</option>
                </select>
              </label>
              {sourceType !== 'camera' && (
                <label>
                  {sourceType === 'rtsp' ? 'RTSP camera URL' : 'Stream or Embed URL'}
                  <input
                    required
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    placeholder={
                      sourceType === 'rtsp'
                        ? 'rtsp://camera-address/live'
                        : 'https://... (.m3u8, .mp4, /whep, YouTube, Twitch, Kick, iframe URL)'
                    }
                  />
                </label>
              )}
              <label>
                Description
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="League, camera angle, or broadcast source details"
                />
              </label>
              <button className="primary" type="submit" disabled={busy}>
                {busy ? 'Creating…' : 'Create live channel'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* roomy stage removed — hero Live TV is the single stage */}

          </section>
  );
}
