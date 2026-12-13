/**
 * Global live transmission ribbon — real PL fixtures + catalog live events + active channels.
 * Mounted under the topbar on every authenticated page.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { api, fetchFootballLeagues, type PlFixture } from '../lib/api';
import { useData } from '../context/DataContext';
import { useClock } from '../hooks/useClock';

type StreamLite = {
  id: string;
  title: string;
  is_active?: boolean;
  source_type?: string;
};

type Props = {
  onOpenLive?: () => void;
  onOpenEvent?: () => void;
};

export function LiveBroadcastRibbon({ onOpenLive }: Props) {
  const { events } = useData();
  const now = useClock();
  const [plLive, setPlLive] = useState<PlFixture[]>([]);
  const [plAll, setPlAll] = useState<PlFixture[]>([]);
  const [streams, setStreams] = useState<StreamLite[]>([]);
  const [source, setSource] = useState('');

  const refresh = useCallback(async () => {
    try {
      const pl = await fetchFootballLeagues('ALL');
      const live = Array.isArray(pl?.live) ? pl.live : [];
      const fixtures = Array.isArray(pl?.fixtures) ? pl.fixtures : [];
      setPlLive(live.length ? live : fixtures.filter((f) => f.status === 'Live'));
      setPlAll(fixtures);
      setSource(pl?.source || '');
    } catch {
      /* keep previous */
    }
    try {
      const res = await api<{ ok: boolean; streams: StreamLite[] }>('/streams');
      setStreams((res.streams || []).filter((s) => s.is_active !== false));
    } catch {
      /* streams optional */
    }
  }, []);

  useEffect(() => {
    void refresh();
    const t = window.setInterval(() => void refresh(), 45_000);
    return () => window.clearInterval(t);
  }, [refresh]);

  const catalogLive = events.filter((e) => {
    if (e.status === 'Live') return true;
    const start = new Date(e.starts_at).getTime();
    const end = e.ends_at ? new Date(e.ends_at).getTime() : start + 2 * 3600 * 1000;
    return start <= now && end >= now;
  });

  const tickerItems: { key: string; kind: string; text: string; live?: boolean }[] = [];

  plLive.forEach((f) => {
    tickerItems.push({
      key: `pl-${f.id}`,
      kind: f.league_code || 'LIVE',
      live: true,
      text: `${f.home_short || f.home_team} ${f.home_score ?? 0}–${f.away_score ?? 0} ${f.away_short || f.away_team} · ${f.status_detail || 'LIVE'}`,
    });
  });

  if (!plLive.length) {
    plAll.slice(0, 4).forEach((f) => {
      tickerItems.push({
        key: `pls-${f.id}`,
        kind: f.league_code || 'LIVE',
        text: `${f.home_short || f.home_team} vs ${f.away_short || f.away_team} · ${f.status}`,
      });
    });
  }

  catalogLive.slice(0, 4).forEach((e) => {
    tickerItems.push({
      key: `ev-${e.id}`,
      kind: e.sport_name || 'EVENT',
      live: true,
      text: `${e.home_team} ${e.home_score ?? 0}–${e.away_score ?? 0} ${e.away_team}`,
    });
  });

  streams.slice(0, 4).forEach((s) => {
    tickerItems.push({
      key: `st-${s.id}`,
      kind: 'ON AIR',
      live: true,
      text: s.title,
    });
  });

  if (!tickerItems.length) {
    tickerItems.push({
      key: 'idle',
      kind: 'STUDIO',
      text: 'No live transmission right now — open Live TV to start a channel or wait for PL kickoff',
    });
  }

  return (
    <div className="broadcast-ribbon" role="region" aria-label="Live transmission ticker">
      <button type="button" className="broadcast-ribbon-live" onClick={onOpenLive}>
        <span className="live-dot" />
        LIVE TV
      </button>
      <div className="broadcast-ribbon-track">
        <div className="broadcast-ribbon-scroll">
          {tickerItems.map((item) => (
            <span key={item.key} className={`broadcast-chip${item.live ? ' is-live' : ''}`}>
              <em>{item.kind}</em>
              {item.text}
            </span>
          ))}
          {/* duplicate for seamless scroll feel */}
          {tickerItems.map((item) => (
            <span key={`${item.key}-2`} className={`broadcast-chip${item.live ? ' is-live' : ''}`}>
              <em>{item.kind}</em>
              {item.text}
            </span>
          ))}
        </div>
      </div>
      <div className="broadcast-ribbon-meta">
        <span>{plLive.length} matches live</span>
        <span>{streams.length} channels</span>
        <span>{catalogLive.length} events</span>
        {source ? <span className="muted">feed · {source}</span> : null}
      </div>
    </div>
  );
}
