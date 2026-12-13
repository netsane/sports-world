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
    title: 'NOW PLAYING · Low-latency live',
    description: 'Mux LL-HLS continuous live (live=1).',
    source_type: 'external',
    playback_url: 'https://stream.mux.com/v69RSHhFelSm4701snP22dYz2jICy4E4FUyk02rW4gxRM.m3u8',
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'live-wowza-edge',
    title: 'LIVE · Edge feed B',
    description: 'Continuous live media-sequence stream.',
    source_type: 'external',
    playback_url: 'https://playertest.longtailvideo.com/adaptive/wowzaid3/playlist.m3u8',
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'live-mux-test',
    title: 'LIVE · Standby C',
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




type StageChannel = {
  id: string;
  title: string;
  url: string;
  kind: 'now' | 'live' | 'kickoff';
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
    const lives: StageChannel[] = (FALLBACK_FAST_STREAMS || []).map((s, i) => ({
      id: s.id,
      title: i === 0 ? `NOW PLAYING · ${s.title}` : s.title,
      url: s.playback_url,
      kind: (i === 0 ? 'now' : 'live') as 'now' | 'live',
    }));

    const rolled = (WEEKEND_FIXTURES || []).map((f) => ({
      ...f,
      kickoff_eat: rollKickoffToUpcoming(f.kickoff_eat, nowMs) || f.kickoff_eat,
    })).sort((a, b) => String(a.kickoff_eat || '').localeCompare(String(b.kickoff_eat || '')));

    const nextKick = rolled[0];
    const kickoff: StageChannel = {
      id: 'kickoff-board',
      title: "LIVE · Today's kickoffs (EAT)",
      url: FALLBACK_FAST_STREAMS[0]?.playback_url || lives[0]?.url || '',
      kind: 'kickoff',
      kickoffEat: nextKick?.kickoff_eat,
      fixtureLabel: nextKick ? `${nextKick.home_team} vs ${nextKick.away_team}` : undefined,
    };

    return lives.length ? [...lives, kickoff] : [kickoff];
  } catch {
    const url = FALLBACK_FAST_STREAMS[0]?.playback_url || '';
    return [{ id: 'now', title: 'NOW PLAYING', url, kind: 'now' }];
  }
}

const PAST_PLAYS_ARCHIVE = [
  { id: 'pp-2002', year: '2002', title: '2002 World Cup & European Showdown', match: 'Real Madrid vs Leverkusen / Brazil vs Germany', note: 'Early-2000s classic highlight & full replay index.' },
  { id: 'pp-2004', year: '2004', title: '2003–04 Invincibles Finale Play', match: 'Arsenal FC · 38-Match Unbeaten Run', note: 'Historic unbeaten league campaign archive play.' },
  { id: 'pp-2005', year: '2005', title: '2005 Istanbul Night Comeback', match: 'Liverpool FC vs AC Milan', note: 'Second-half comeback & penalty shootout classic.' },
  { id: 'pp-2008', year: '2008', title: '2008 Moscow European Night', match: 'Manchester United vs Chelsea', note: 'Champions League final & rain-soaked shootout.' },
  { id: 'pp-2009', year: '2009', title: '2009 Sextuple & Tactical Peak', match: 'FC Barcelona · Domestic & Continental Sweep', note: 'Six-trophy calendar year archive highlight.' },
  { id: 'pp-2010', year: '2010', title: '2010 Continental Treble Play', match: 'Inter Milan · Serie A, Coppa & UCL', note: 'Complete treble run chronicle.' },
  { id: 'pp-2012', year: '2012', title: '2011–12 Final-Day Drama', match: 'Manchester City vs QPR', note: 'Stoppage-time championship decider.' },
  { id: 'pp-2020', year: '2020', title: '2020 Title & Bubble Crown', match: 'Liverpool FC & LA Lakers', note: '2020 championship plays & highlights.' },
  { id: 'pp-2023', year: '2023', title: '2023 Treble & Continental Glory', match: 'Manchester City & Saint George SC', note: '2022–23 treble & domestic title plays.' },
  { id: 'pp-2026', year: '2026', title: '2026 Live & Archive Showreel', match: 'Global Football, NBA & Multi-Sport', note: 'Current season live plays & archive reels.' },
];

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
  const [pastSearch, setPastSearch] = useState('');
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
    if (!externalStageUrl && !externalTransmission) return;
    // Board selection → NOW PLAYING (live), never archive highlights
    const liveUrl =
      sequence.find((s) => s.kind === 'now')?.url ||
      FALLBACK_FAST_STREAMS[0]?.playback_url ||
      externalStageUrl ||
      '';
    const title = externalTransmission
      ? `NOW PLAYING · ${externalTransmission.home} vs ${externalTransmission.away}`
      : externalStageTitle || 'NOW PLAYING';
    if (liveUrl) {
      setStageUrl(liveUrl);
      setStageTitle(title);
      setChannelIndex(0);
    }
    window.requestAnimationFrame(() => {
      document.getElementById('transmitting-now')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, [externalStageUrl, externalStageTitle, externalTransmission, sequence]);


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

  const selectChannel = (index: number, resetFails = true) => {
    if (!sequence.length) return;
    const i = ((index % sequence.length) + sequence.length) % sequence.length;
    const ch = sequence[i];
    setChannelIndex(i);
    setStageUrl(ch.url);
    setStageTitle(ch.title);
    if (resetFails) failGuard.current = 0;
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
            <h2>Live TV · Match stage</h2>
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
                key={stageUrl + String(channelIndex)}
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
                Sequential · CH {channelIndex + 1}/{sequence.length}
                {current ? ` · ${current.kind}` : ''}
              </div>
              <div className="seq-nav">
                <button type="button" className="ghost seq-btn" onClick={() => selectChannel(channelIndex - 1)}>
                  ◀ Prev
                </button>
                <button type="button" className="ghost seq-btn" onClick={() => selectChannel(channelIndex + 1)}>
                  Next ▶
                </button>
              </div>
              <div className="seq-picks">
                {sequence.map((ch, idx) => (
                  <button
                    key={ch.id}
                    type="button"
                    className={`live-tv-pick${channelIndex === idx ? ' is-active' : ''}`}
                    onClick={() => selectChannel(idx)}
                  >
                    <strong>
                      CH{idx + 1} · {ch.kind === 'now' ? 'NOW' : ch.kind === 'kickoff' ? 'KO' : 'LIVE'} · {ch.fixtureLabel || ch.title}
                    </strong>
                    <span>
                      {ch.kind === 'kickoff' ? (
                        <><span className="live-pulse" style={{ marginRight: 6 }}>LIVE</span>Today&apos;s kickoffs on screen</>
                      ) : ch.kind === 'now' ? (
                        <><span className="live-pulse" style={{ marginRight: 6 }}>NOW</span>Main on-air feed</>
                      ) : (
                        <><span className="live-pulse" style={{ marginRight: 6 }}>LIVE</span>Standby feed</>
                      )}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="panel" id="transmitting-now">
        <div className="panel-head">
          <h2>
            <span className="live-pulse">TRANSMITTING RIGHT NOW</span> · Live TV Channels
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
                    setStageUrl(liveUrl);
                    setStageTitle(`NOW PLAYING · ${f.home_team} vs ${f.away_team}`);
                    setChannelIndex(0);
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

      <div className="panel">
        <div className="panel-head">
          <h2>Sports World uploads · Replay & highlights</h2>
          <span className="muted">{media.length} saved videos</span>
        </div>
        <div className="panel-body">
          {media.length === 0 ? (
            <p className="muted">
              No uploaded videos are registered in the media library yet.
            </p>
          ) : (
            <div className="live-stream-grid">
              {media.map((item) => (
                <article className="live-stream-card" key={`media-${item.id}`}>
                  <div className="live-stream-screen">
                    <PlayerFrame src={item.url} title={item.title} autoPlay />
                  </div>
                  <div className="live-stream-info">
                    <div className="live-stream-title">
                      <strong>{item.title}</strong>
                      <span className="badge">{(item.kind || 'REPLAY').toUpperCase()}</span>
                    </div>
                    <small className="muted">
                      {item.sport_name || 'Sports World'}
                      {item.duration_sec ? ` · ${item.duration_sec}s` : ''}
                    </small>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {true && (
        <div className="panel">
          <div className="panel-head">
            <h2>Broadcast control room · Any Stream Source</h2>
            <span className="badge">Operator access</span>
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
                  <option value="external">
                    Any External URL (HLS .m3u8, MP4, WHEP, YouTube, Twitch, Kick, Embed)
                  </option>
                  <option value="camera">Webcam / USB camera (WHIP)</option>
                  <option value="rtsp">IP camera / CCTV (RTSP / RTSPS)</option>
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

      {/* Past Plays All (2002–Present) */}
      <div className="panel">
        <div className="panel-head">
          <h2>Past Plays All · Complete Archive (2002–Present)</h2>
          <span className="muted">
            {PAST_PLAYS_ARCHIVE.length} classic eras + {events.length} catalog matches
          </span>
        </div>
        <div className="panel-body">
          <div className="controls wrap">
            <input
              placeholder="Filter all past plays by year, club, match, or highlight…"
              value={pastSearch}
              onChange={(e) => setPastSearch(e.target.value)}
            />
          </div>
          <div className="live-stream-grid">
            {PAST_PLAYS_ARCHIVE.filter((p) => {
              const q = pastSearch.trim().toLowerCase();
              if (!q) return true;
              return `${p.year} ${p.title} ${p.match} ${p.note}`.toLowerCase().includes(q);
            }).map((p) => (
              <article
                key={p.id}
                className="soft-card"
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  setStageTitle(`${p.year} · ${p.title}`);
                  // Prefer a real MW14 highlight so bottom cards always play something valid
                  const pick = WEEKEND_STREAMS[Math.abs(p.year.charCodeAt(0)) % WEEKEND_STREAMS.length];
                  setStageUrl(pick?.highlight_url || pick?.stream_url || 'https://www.youtube.com/watch?v=rnMOttMTmdw');
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <strong>{p.year} · {p.title}</strong>
                  <span className="badge">{p.year}</span>
                </div>
                <p style={{ marginTop: 6, fontSize: 13 }}>{p.match}</p>
                <p className="muted" style={{ marginTop: 4, fontSize: 12 }}>{p.note}</p>
              </article>
            ))}
          </div>
          {events.length > 0 ? (
            <div style={{ marginTop: 14 }}>
              <h3 style={{ margin: '0 0 8px', fontSize: 13 }}>All Seeded Past &amp; Catalog Match Plays ({events.length})</h3>
              <div className="live-stream-grid">
                {events
                  .filter((ev) => {
                    const q = pastSearch.trim().toLowerCase();
                    if (!q) return true;
                    return `${ev.title || ''} ${ev.home_team || ''} ${ev.away_team || ''} ${ev.venue || ''} ${ev.summary || ''}`
                      .toLowerCase()
                      .includes(q);
                  })
                  .map((ev) => (
                    <article
                      key={`past-ev-${ev.id}`}
                      className="soft-card"
                      style={{ cursor: 'pointer' }}
                      onClick={() => {
                        setStageTitle(`${ev.home_team || ev.title} ${ev.away_team ? `vs ${ev.away_team}` : ''}`);
                        const byTeam = WEEKEND_STREAMS.find(
                          (s) =>
                            (ev.home_team && s.fixture_label.includes(ev.home_team)) ||
                            (ev.away_team && s.fixture_label.includes(ev.away_team)) ||
                            (ev.title && s.title.includes(ev.title))
                        );
                        const url =
                          ev.stream_url ||
                          ev.highlight_url ||
                          byTeam?.highlight_url ||
                          byTeam?.stream_url ||
                          WEEKEND_STREAMS[0]?.highlight_url ||
                          'https://www.youtube.com/watch?v=NQlZ2ADavLQ';
                        setStageUrl(url);
                      }}
                    >
                      <strong>{ev.home_team || ev.title} {ev.away_team ? `vs ${ev.away_team}` : ''}</strong>
                      <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                        {ev.status} · {ev.home_score ?? 0}:{ev.away_score ?? 0} · {ev.venue || 'Stadium'}
                      </div>
                      {ev.summary ? <p style={{ marginTop: 6, fontSize: 12 }}>{ev.summary}</p> : null}
                    </article>
                  ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>

    </section>
  );
}
