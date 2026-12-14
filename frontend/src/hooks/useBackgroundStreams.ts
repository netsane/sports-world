import { useCallback, useEffect, useState } from 'react';
import Hls from 'hls.js';
import { api, fetchFootballLeagues, type PlFixture } from '../lib/api';
import { isDirectVideoUrl } from '../lib/sportResources';

export type BackgroundStreamItem = {
  id: string;
  title: string;
  description?: string;
  source_type?: 'camera' | 'rtsp' | 'external' | string;
  playback_url?: string;
  publish_url?: string | null;
  event_id?: string | null;
  is_active?: boolean;
  created_at?: string;
};

export function useBackgroundStreams(enabled = true) {
  const [streams, setStreams] = useState<BackgroundStreamItem[]>([]);
  const [liveFixtures, setLiveFixtures] = useState<PlFixture[]>([]);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');
  const [warmedUrls, setWarmedUrls] = useState<string[]>([]);

  const syncBackgroundStreams = useCallback(async () => {
    if (!enabled) return;
    try {
      const res = await api<{ streams?: BackgroundStreamItem[] }>('/streams');
      const active = (res.streams || []).filter((s) => s.is_active !== false);
      setStreams(active);
      setLastSyncedAt(new Date().toISOString());

      // Pre-warm direct video / HLS URLs in the background so playback starts faster
      const candidates = active
        .map((s) => String(s.playback_url || '').trim())
        .filter((u) => Boolean(u) && (isDirectVideoUrl(u) || u.includes('.m3u8')))
        .slice(0, 4);

      const nextWarmed: string[] = [];
      for (const url of candidates) {
        try {
          if (url.includes('.m3u8') && Hls.isSupported()) {
            const hls = new Hls({
              enableWorker: true,
              lowLatencyMode: true,
              autoStartLoad: true,
              maxBufferLength: 6,
            });
            const probe = document.createElement('video');
            probe.muted = true;
            probe.preload = 'auto';
            hls.loadSource(url);
            hls.attachMedia(probe);
            window.setTimeout(() => {
              hls.destroy();
              probe.remove();
            }, 8000);
          } else {
            const probe = document.createElement('video');
            probe.muted = true;
            probe.preload = 'metadata';
            probe.src = url;
            probe.load();
            window.setTimeout(() => {
              probe.removeAttribute('src');
              probe.load();
              probe.remove();
            }, 6000);
          }
          nextWarmed.push(url);
        } catch {
          /* ignore background warm-up error */
        }
      }
      setWarmedUrls(nextWarmed);
    } catch {
      /* keep previous stream list */
    }

    try {
      const pl = await fetchFootballLeagues('ALL');
      setLiveFixtures(pl?.live || []);
    } catch {
      /* keep previous fixtures */
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    void syncBackgroundStreams();
    const timer = window.setInterval(() => void syncBackgroundStreams(), 90_000);
    return () => window.clearInterval(timer);
  }, [enabled, syncBackgroundStreams]);

  return {
    streams,
    liveFixtures,
    lastSyncedAt,
    warmedUrls,
    refreshBackgroundStreams: syncBackgroundStreams,
  };
}
