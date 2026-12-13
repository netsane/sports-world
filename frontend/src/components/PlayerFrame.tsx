import React, { useEffect, useId, useRef, useState } from 'react';
import Hls from 'hls.js';
import { classifyMediaUrl, extractIframeSrc, toEmbedUrl } from '../lib/mediaUrl';

/**
 * Robust multi-format stage player.
 * YouTube / Vimeo / Twitch / Kick / HLS / MP4 / WHEP / generic iframe.
 * Fully remounts when `src` changes so every selection actually loads.
 */
export function PlayerFrame({
  src,
  title = 'Stream',
  autoPlay = true,
  onFatalError,
  onEnded,
  onPlaying,
  startTimeoutMs = 12000,
}: {
  src?: string | null;
  title?: string;
  autoPlay?: boolean;
  onFatalError?: (src: string, message: string) => void;
  onEnded?: (src: string) => void;
  onPlaying?: (src: string) => void;
  startTimeoutMs?: number;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const onFatalErrorRef = useRef(onFatalError);
  const onEndedRef = useRef(onEnded);
  const onPlayingRef = useRef(onPlaying);
  onFatalErrorRef.current = onFatalError;
  onEndedRef.current = onEnded;
  onPlayingRef.current = onPlaying;
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const instanceKey = useId();
  const shellRef = useRef<HTMLDivElement>(null);
  const [isFs, setIsFs] = useState(false);

  useEffect(() => {
    const onFs = () => {
      const el = document.fullscreenElement || (document as unknown as { webkitFullscreenElement?: Element }).webkitFullscreenElement;
      setIsFs(!!el && (el === shellRef.current || shellRef.current?.contains(el as Node)));
    };
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs as EventListener);
    return () => {
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('webkitfullscreenchange', onFs as EventListener);
    };
  }, []);

  const toggleFullscreen = async () => {
    const shell = shellRef.current;
    const video = videoRef.current;
    try {
      const doc = document as Document & {
        webkitExitFullscreen?: () => void;
        fullscreenElement?: Element | null;
        webkitFullscreenElement?: Element | null;
      };
      const active = doc.fullscreenElement || doc.webkitFullscreenElement;
      if (active) {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else doc.webkitExitFullscreen?.();
        return;
      }
      // Prefer shell (works for iframe embeds too); fall back to video element
      const target: HTMLElement = shell || video || document.documentElement;
      const anyT = target as HTMLElement & {
        webkitRequestFullscreen?: () => void;
        webkitEnterFullscreen?: () => void;
      };
      if (target.requestFullscreen) await target.requestFullscreen();
      else if (anyT.webkitRequestFullscreen) anyT.webkitRequestFullscreen();
      else if (video && anyT.webkitEnterFullscreen) {
        // iOS Safari native video fullscreen
        (video as HTMLVideoElement & { webkitEnterFullscreen?: () => void }).webkitEnterFullscreen?.();
      }
    } catch {
      /* user gesture / policy */
    }
  };

  const raw = extractIframeSrc(String(src || '').trim());
  const kind = classifyMediaUrl(raw);
  const embed = toEmbedUrl(raw);

  // Reset error when source changes
  useEffect(() => {
    setError('');
    setLoading(true);
  }, [raw]);

  // Embed providers (YouTube etc.): treat as playing after short settle; end not available on iframe
  useEffect(() => {
    if (!raw) return;
    if (!(kind === 'youtube' || kind === 'vimeo' || kind === 'twitch' || kind === 'kick' || kind === 'iframe')) return;
    setLoading(false);
    const tPlay = window.setTimeout(() => onPlayingRef.current?.(raw), 1200);
    return () => window.clearTimeout(tPlay);
  }, [raw, kind]);

  // Native video / HLS / WHEP
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !raw) return;
    if (kind === 'youtube' || kind === 'vimeo' || kind === 'twitch' || kind === 'kick' || kind === 'facebook' || kind === 'dailymotion' || kind === 'iframe') {
      return;
    }

    let cancelled = false;
    let started = false;

    const cleanupHls = () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };

    const markPlaying = () => {
      if (cancelled || started) return;
      started = true;
      setLoading(false);
      onPlayingRef.current?.(raw);
    };
    const tryPlay = () => {
      if (!autoPlay || cancelled) return;
      video.muted = true;
      video.play().then(() => markPlaying()).catch(() => {});
    };
    const onEndedHandler = () => { if (!cancelled) onEndedRef.current?.(raw); };
    video.addEventListener('ended', onEndedHandler);
    video.addEventListener('playing', markPlaying);
    const startTimer = window.setTimeout(() => {
      if (!cancelled && !started && kind !== 'youtube') {
        const msg = 'Did not start — next channel…';
        setError(msg);
        setLoading(false);
        onFatalErrorRef.current?.(raw, msg);
      }
    }, Math.max(5000, startTimeoutMs));

    cleanupHls();
    video.removeAttribute('src');
    video.load();

    if (kind === 'hls' || /\.m3u8/i.test(raw)) {
      // Local encoder offline → clear error instead of 403/CORS noise
      if (/localhost|127\.0\.0\.1|:8888|:8554/i.test(raw)) {
        setError('Local live encoder offline. Pick a LIVE channel from the list.');
        setLoading(false);
        return () => {
          cancelled = true;
        };
      }
      if (Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
          backBufferLength: 30,
          maxBufferLength: 12,
          maxMaxBufferLength: 24,
          liveSyncDurationCount: 2,
          liveMaxLatencyDurationCount: 6,
          liveDurationInfinity: true,
          highBufferWatchdogPeriod: 1,
          nudgeMaxRetry: 5,
          maxLiveSyncPlaybackRate: 1.5,
          xhrSetup: (xhr: XMLHttpRequest) => {
            try {
              xhr.withCredentials = false;
            } catch {
              /* ignore */
            }
          },
        });
        hlsRef.current = hls;
        hls.loadSource(raw);
        hls.attachMedia(video);
        const jumpLiveEdge = () => {
          try {
            const d = hls.liveSyncPosition;
            if (typeof d === 'number' && Number.isFinite(d)) {
              video.currentTime = d;
            } else if (video.seekable && video.seekable.length) {
              const end = video.seekable.end(video.seekable.length - 1);
              if (Number.isFinite(end) && end > 0) video.currentTime = Math.max(0, end - 1.5);
            }
          } catch {
            /* ignore */
          }
        };
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          if (cancelled) return;
          jumpLiveEdge();
          setLoading(false);
          tryPlay();
        });
        hls.on(Hls.Events.LEVEL_LOADED, (_e, data) => {
          if (cancelled || !data || !data.details || !data.details.live) return;
          try {
            const liveSync = hls.liveSyncPosition;
            if (typeof liveSync === 'number' && video.currentTime && liveSync - video.currentTime > 8) {
              video.currentTime = liveSync;
            }
          } catch {
            /* ignore */
          }
        });
        hls.on(Hls.Events.ERROR, (_e, data) => {
          if (!data?.fatal || cancelled) return;
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            try {
              hls.startLoad();
              window.setTimeout(() => {
                try {
                  const liveSync = hls.liveSyncPosition;
                  if (typeof liveSync === 'number') video.currentTime = liveSync;
                  tryPlay();
                } catch { /* ignore */ }
              }, 400);
              return;
            } catch {
              /* fall through */
            }
          }
          if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            try {
              hls.recoverMediaError();
              tryPlay();
              return;
            } catch {
              /* fall through */
            }
          }
          setError('Live stream failed to load. Try another LIVE channel.');
          setLoading(false);
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = raw;
        video.addEventListener('loadeddata', () => setLoading(false), { once: true });
        tryPlay();
      } else {
        setError('HLS not supported in this browser.');
        setLoading(false);
      }
      return () => {
        cancelled = true;
        window.clearTimeout(startTimer);
        video.removeEventListener('ended', onEndedHandler);
        video.removeEventListener('playing', markPlaying);
        cleanupHls();
      };
    }

    if (kind === 'whep') {
      let pc: RTCPeerConnection | null = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
      });
      pc.addTransceiver('video', { direction: 'recvonly' });
      pc.addTransceiver('audio', { direction: 'recvonly' });
      pc.ontrack = (ev) => {
        if (video.srcObject !== ev.streams[0]) {
          video.srcObject = ev.streams[0];
          setLoading(false);
          tryPlay();
        }
      };
      (async () => {
        try {
          const offer = await pc!.createOffer();
          await pc!.setLocalDescription(offer);
          const res = await fetch(raw, {
            method: 'POST',
            headers: { 'Content-Type': 'application/sdp' },
            body: offer.sdp || '',
          });
          if (!res.ok) throw new Error(`WHEP ${res.status}`);
          const answer = await res.text();
          await pc!.setRemoteDescription({ type: 'answer', sdp: answer });
        } catch (e) {
          if (!cancelled) {
            setError(e instanceof Error ? e.message : 'WHEP failed');
            setLoading(false);
          }
        }
      })();
      return () => {
        cancelled = true;
        pc?.close();
        pc = null;
        video.srcObject = null;
      };
    }

    // Direct MP4 / WebM / etc.
    // Never set crossOrigin here: many public demo hosts omit CORS headers.
    // Playback works fine without it; only canvas/WebGL sampling needs CORS.
    video.removeAttribute('crossorigin');
    video.preload = 'auto';
    video.src = raw;
    const onReady = () => {
      if (cancelled) return;
      setLoading(false);
      tryPlay();
    };
    const onErr = () => {
      if (cancelled) return;
      const code = video.error?.code;
      const detail =
        code === 1
          ? 'Playback aborted'
          : code === 2
            ? 'Network error loading video'
            : code === 3
              ? 'Video decode failed'
              : code === 4
                ? 'Source not supported or blocked (403/CORS)'
                : 'Unable to play this video source.';
      setError(detail);
      setLoading(false);
      onFatalErrorRef.current?.(raw, detail);
    };
    video.addEventListener('loadeddata', onReady);
    video.addEventListener('canplay', onReady, { once: true });
    video.addEventListener('error', onErr);
    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
      video.removeEventListener('ended', onEndedHandler);
      video.removeEventListener('playing', markPlaying);
      video.removeEventListener('loadeddata', onReady);
      video.removeEventListener('canplay', onReady);
      video.removeEventListener('error', onErr);
      cleanupHls();
      video.removeAttribute('src');
      video.load();
    };
  }, [raw, kind, autoPlay, startTimeoutMs]);

  if (!raw) {
    return (
      <div className="player-frame player-frame--empty" ref={shellRef}>
        <span>No stream selected</span>
      </div>
    );
  }

  const fsBtn = (
    <button
      type="button"
      className={`player-fs-btn${isFs ? ' is-fs' : ''}`}
      onClick={() => void toggleFullscreen()}
      aria-label={isFs ? 'Exit full screen' : 'Full screen'}
      title={isFs ? 'Exit full screen' : 'Full screen'}
    >
      {isFs ? '✕' : '⛶'}
    </button>
  );

  // Embed providers (YouTube etc.) — key forces full remount on URL change
  if (
    kind === 'youtube' ||
    kind === 'vimeo' ||
    kind === 'twitch' ||
    kind === 'kick' ||
    kind === 'facebook' ||
    kind === 'dailymotion' ||
    kind === 'iframe'
  ) {
    const srcUrl =
      kind === 'youtube'
        ? embed // already nocookie + autoplay + mute from toEmbedUrl
        : embed || raw;

    return (
      <div className="player-frame player-frame--stage" data-kind={kind} ref={shellRef}>
        {fsBtn}
        {loading && !error ? <div className="player-frame__loading">Loading…</div> : null}
        {error ? (
          <div className="player-frame__error">
            <p>{error}</p>
            <a href={raw} target="_blank" rel="noreferrer">
              Open source
            </a>
          </div>
        ) : (
          <iframe
            key={`${instanceKey}-${srcUrl}`}
            title={title}
            src={srcUrl}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => setLoading(false)}
            onError={() => {
              setError('Embed failed to load');
              setLoading(false);
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div className="player-frame player-frame--stage" data-kind={kind} ref={shellRef}>
      {fsBtn}
      {loading && !error ? <div className="player-frame__loading">Loading…</div> : null}
      {error ? (
        <div className="player-frame__error">
          <p>{error}</p>
          <a href={raw} target="_blank" rel="noreferrer">
            Open source
          </a>
        </div>
      ) : null}
      <video
        ref={videoRef}
        title={title}
        controls
        playsInline
        // @ts-expect-error webkit attribute for iOS
        webkit-playsinline="true"
        x-webkit-airplay="allow"
        preload="auto"
        muted={autoPlay}
        autoPlay={autoPlay}
        style={{ width: '100%', height: '100%', objectFit: 'contain', background: '#000' }}
      />
    </div>
  );
}

export default PlayerFrame;
