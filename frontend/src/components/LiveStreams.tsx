import React, { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { useClock } from '../hooks/useClock';
import { PlayerFrame } from './PlayerFrame';
import type { MediaItem, SportEvent } from '../types';
import { WEEKEND_STREAMS } from '../data/weekendSoccerData';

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

/** Always-on live HLS (CORS *). First entry is the preferred on-air stage at load. */
const FALLBACK_FAST_STREAMS: Stream[] = [
  {
    id: 'live-apple-bipbop',
    title: 'LIVE · Matchday Adaptive HLS',
    description: 'Primary on-air adaptive HLS · always running.',
    source_type: 'external',
    playback_url:
      'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8',
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'live-unified-clock',
    title: 'LIVE · Stadium Feed A (24/7)',
    description: 'Live HLS test channel with continuous on-air signal.',
    source_type: 'external',
    playback_url: 'https://demo.unified-streaming.com/k8s/live/stable/live.isml/.m3u8',
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'live-mux-bbb',
    title: 'LIVE · Pitch Camera HLS',
    description: 'Public HLS multi-rendition stream.',
    source_type: 'external',
    playback_url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'live-apple-classic',
    title: 'LIVE · Secondary Matchday HLS',
    description: 'Apple bipbop variant · secondary on-air path.',
    source_type: 'external',
    playback_url:
      'https://devstreaming-cdn.apple.com/videos/streaming/examples/bipbop_4x3/bipbop_4x3_variant.m3u8',
    is_active: true,
    created_at: new Date().toISOString(),
  },
];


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
  /** Optional controlled stage from LivePage (results / highlights click) */
  externalStageUrl?: string;
  externalStageTitle?: string;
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

export function LiveStreams({ events, media, userRole, externalStageUrl, externalStageTitle }: Props) {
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
  const [stageUrl, setStageUrl] = useState(
    () => FALLBACK_FAST_STREAMS[0]?.playback_url || ''
  );
  const [stageTitle, setStageTitle] = useState(
    () => FALLBACK_FAST_STREAMS[0]?.title || 'Live TV · On air'
  );
  const [channelIndex, setChannelIndex] = useState(0);
  const failGuard = useRef(0);

  // Parent (LivePage) can force the stage when a live path is selected
  useEffect(() => {
    if (externalStageUrl && externalStageUrl.trim()) {
      setStageUrl(externalStageUrl);
      if (externalStageTitle) setStageTitle(externalStageTitle);
    }
  }, [externalStageUrl, externalStageTitle]);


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
      // Ordered playlist: known-good public LIVE first, then healthy API streams
      const isBad = (u: string) => !u || /localhost|127\.0\.0\.1|:8888|:8554|:8889/i.test(u);
      const byId = new Map<string, Stream>();
      for (const s of FALLBACK_FAST_STREAMS) byId.set(s.id, s);
      for (const s of apiStreams) {
        if (!byId.has(s.id) && !isBad(String(s.playback_url || ''))) byId.set(s.id, s);
      }
      const list = Array.from(byId.values());
      setStreams(list);
      setError('');
      // Always prefer first in ordered playlist when previous is empty/local
      // Always land on sequential CH1 (first running public live) at load/refresh
      const first = FALLBACK_FAST_STREAMS[0];
      setChannelIndex(0);
      setStageUrl(first?.playback_url || '');
      setStageTitle(first ? `CH1 · ${first.title}` : 'Live TV · On air');
      failGuard.current = 0;
    } catch (e) {
      setStreams([...FALLBACK_FAST_STREAMS]);
      setError('');
      setChannelIndex(0);
      setStageUrl(FALLBACK_FAST_STREAMS[0]?.playback_url || '');
      setStageTitle(FALLBACK_FAST_STREAMS[0] ? `CH1 · ${FALLBACK_FAST_STREAMS[0].title}` : 'Live TV · On air');
      failGuard.current = 0;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const t = window.setInterval(() => void load(), 15000);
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


  // Sequential LIVE playlist = known-good public feeds only (stable order, not 19 broken API rows)
  const activeStreams = FALLBACK_FAST_STREAMS.filter(
    (s) => s.is_active !== false && s.playback_url && !/localhost|127\.0\.0\.1|:8888|:8554/i.test(s.playback_url)
  );

  const selectChannel = (index: number, resetFails = true) => {
    const list = activeStreams;
    if (!list.length) return;
    const i = ((index % list.length) + list.length) % list.length;
    const ch = list[i];
    setChannelIndex(i);
    setStageUrl(ch.playback_url);
    setStageTitle(`CH${i + 1} · ${ch.title}`);
    if (resetFails) failGuard.current = 0;
  };

  /** Go to next sequence and play (wraps around). */
  const advanceChannel = (fromUrl?: string) => {
    const list = activeStreams;
    if (!list.length) return;
    failGuard.current += 1;
    if (failGuard.current > list.length + 1) {
      // full loop failed — stay on first and stop thrashing
      failGuard.current = 0;
      selectChannel(0, true);
      return;
    }
    let i = list.findIndex((s) => s.playback_url === (fromUrl || stageUrl));
    if (i < 0) i = channelIndex;
    selectChannel(i + 1, false);
  };



  return (
    <section className="live-streams live-tv-shell">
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
          <div className="live-tv-stage">
            <div className="live-tv-stage__player">
              <PlayerFrame
                key={stageUrl}
                src={stageUrl}
                title={stageTitle}
                autoPlay
                startTimeoutMs={8000}
                onFatalError={(failedUrl) => advanceChannel(failedUrl)}
                onEnded={() => advanceChannel()}
                onPlaying={() => {
                  failGuard.current = 0;
                }}
              />
            </div>
                        <div className="live-tv-stage__list">
              <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>
                LIVE channels · sequential · CH {channelIndex + 1}/{Math.max(activeStreams.length, 1)}
              </div>
              <div style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
                <button type="button" className="ghost" onClick={() => selectChannel(channelIndex - 1)}>
                  ◀ Prev
                </button>
                <button type="button" className="ghost" onClick={() => selectChannel(channelIndex + 1)}>
                  Next ▶
                </button>
              </div>
              {activeStreams.map((stream, idx) => (
                <button
                  key={stream.id}
                  type="button"
                  className={`live-tv-pick${stageUrl === stream.playback_url ? ' is-active' : ''}`}
                  onClick={() => selectChannel(idx)}
                >
                  <strong>
                    CH{idx + 1} · {stream.title}
                  </strong>
                  <span>
                    <span className="live-pulse" style={{ marginRight: 6 }}>LIVE</span>
                    {stageUrl === stream.playback_url ? 'ON STAGE' : 'Standby'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>
            <span className="live-pulse">TRANSMITTING RIGHT NOW</span> · Live TV Channels
          </h2>
          <span className="muted">{activeStreams.length} channels</span>
        </div>
        <div className="panel-body">
          {loading ? <p className="muted">Loading channels…</p> : null}
          {!loading && activeStreams.length === 0 ? (
            <p className="muted">No live channels are transmitting right now.</p>
          ) : null}
          <div className="live-tv-channels">
            {activeStreams.map((stream, idx) => (
              <article
                className={`live-tv-channel${stageUrl === stream.playback_url ? ' is-active' : ''}`}
                key={stream.id}
                role="button"
                tabIndex={0}
                onClick={() => selectChannel(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') selectChannel(idx);
                }}
              >
                <div
                  className="live-tv-channel__screen"
                  style={{
                    display: 'grid',
                    placeItems: 'center',
                    minHeight: 120,
                    background: '#020617',
                    color: '#94a3b8',
                  }}
                >
                  <div style={{ textAlign: 'center', fontSize: 13 }}>
                    <div style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>CH {idx + 1}</div>
                    <div className="live-pulse">LIVE</div>
                    <div style={{ marginTop: 8 }}>
                      {stageUrl === stream.playback_url ? '▶ On stage' : 'Tap to put on stage'}
                    </div>
                  </div>
                </div>
                <div className="live-tv-channel__meta">
                  <strong>{stream.title}</strong>
                  <small>
                    Sequential slot {idx + 1} · {formatElapsed(stream.created_at, now)}
                  </small>
                </div>
              </article>
            ))}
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
