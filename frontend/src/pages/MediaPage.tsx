import React from 'react';
import { LiveEventDecor } from '../components/LiveEventDecor';
import { RedRingTitle } from '../components/RedRingTitle';
import { PlayerFrame } from '../components/PlayerFrame';
import { useData } from '../context/DataContext';

export function MediaPage({ onOpenLive }: { onOpenLive?: () => void } = {}) {
  const { media } = useData();

  return (
    <div className="page-shell">
    <LiveEventDecor onOpenLive={onOpenLive} />
    <div className="panel glass-card">
      <div className="panel-head">
        <RedRingTitle title="Highlights library" latencyMs={110} />
        <span className="muted">{media.length}</span>
      </div>
      <div className="panel-body">
        <div className="grid-2">
          {media.map((m) => (
            <div key={m.id} className="soft-card">
              <h3>{m.title}</h3>
              <p className="muted">
                {m.sport_icon} {m.sport_name} · {m.kind} · {m.duration_sec}s
              </p>
              <div style={{ marginTop: 10 }}>
                <PlayerFrame title={m.title} src={m.url} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
    </div>
  );
}
