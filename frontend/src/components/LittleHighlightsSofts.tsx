import React, { useMemo, useState } from 'react';
import { useClock } from '../hooks/useClock';
import type { Club, NewsItem, SportEvent } from '../types';

type Props = {
  clubs?: Club[];
  events?: SportEvent[];
  news?: NewsItem[];
  onOpenLive?: () => void;
};

const LITTLE_HIGHLIGHTS = [
  {
    id: 'lh-2002',
    era: '2002–2005',
    tag: 'Little Highlight',
    club: 'Real Madrid & Liverpool',
    text: '2002–2005 era: iconic European nights, Bernabéu & Anfield atmosphere, and early-2000s league drama.',
  },
  {
    id: 'lh-2004',
    era: '2003–2004',
    tag: 'Little Highlight',
    club: 'Arsenal FC',
    text: 'Unbeaten 38-match Premier League run capped at Highbury—one of football’s rarest milestones.',
  },
  {
    id: 'lh-2010',
    era: '2009–2010',
    tag: 'Little Highlight',
    club: 'Inter Milan & FC Barcelona',
    text: 'Continental treble & sextuple era setting tactical benchmarks across Europe.',
  },
  {
    id: 'lh-2023',
    era: '2020–2026',
    tag: 'Little Highlight',
    club: 'Man City, Saint George & Global Arena',
    text: 'Modern multi-camera & sub-second streaming era linking 2002–present club archives with live feeds.',
  },
];

export function LittleHighlightsSofts({ clubs = [], events = [], news = [], onOpenLive }: Props) {
  const now = useClock(250);
  const [selectedIdx, setSelectedIdx] = useState(0);

  const runningSofts = useMemo(() => {
    const subSec = String(Math.floor((now % 1000) / 100));
    const liveCount = events.filter((e) => e.status === 'Live').length;
    const avgLatency =
      clubs.length > 0
        ? Math.round(clubs.reduce((acc, c) => acc + Number(c.stream_latency_ms || 145), 0) / clubs.length)
        : 142;

    return [
      {
        label: 'SOFT · BUFFER SYNC',
        value: `0.${subSec}s / 1.0s`,
        detail: 'Low-latency ring warm',
      },
      {
        label: 'SOFT · STREAM ENGINE',
        value: 'HLS + WHEP + MP4',
        detail: `${clubs.length} club feeds indexed`,
      },
      {
        label: 'SOFT · TELEMETRY',
        value: `${avgLatency} ms avg`,
        detail: `${liveCount} live catalog matches`,
      },
      {
        label: 'SOFT · ARCHIVE SPAN',
        value: '2002 → 2026',
        detail: `${news.length} chronicles & reports`,
      },
    ];
  }, [now, clubs, events, news]);

  const activeHighlight = LITTLE_HIGHLIGHTS[selectedIdx % LITTLE_HIGHLIGHTS.length];

  return (
    <section className="panel glass-card little-highlights-softs">
      <div className="panel-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span className="red-ring-badge" aria-hidden="true" />
          <h2 className="inside-red-ring-title">Little Highlights &amp; Running Softs</h2>
          <span className="subsec-stream-pill">2002–PRESENT</span>
        </div>
        {onOpenLive ? (
          <button type="button" className="ghost" onClick={onOpenLive}>
            Open Live TV
          </button>
        ) : null}
      </div>

      <div className="panel-body">
        {/* Running Softs strip */}
        <div className="grid-4" style={{ marginBottom: 12 }}>
          {runningSofts.map((soft) => (
            <div key={soft.label} className="soft-card">
              <h3>{soft.label}</h3>
              <p style={{ fontSize: '1.05rem' }}>{soft.value}</p>
              <small className="muted">{soft.detail}</small>
            </div>
          ))}
        </div>

        {/* Little Highlights selector & spotlight */}
        <div className="filter-chips" style={{ marginBottom: 10 }}>
          {LITTLE_HIGHLIGHTS.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              className={`filter-chip${idx === selectedIdx ? ' active' : ''}`}
              onClick={() => setSelectedIdx(idx)}
            >
              {item.era} · {item.club}
            </button>
          ))}
        </div>

        {activeHighlight ? (
          <div className="soft-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <strong>{activeHighlight.club}</strong>
              <span className="badge live">{activeHighlight.era}</span>
            </div>
            <p style={{ marginTop: 6 }}>{activeHighlight.text}</p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
