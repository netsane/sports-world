import React, { useMemo, useState } from 'react';
import { LiveEventDecor } from '../components/LiveEventDecor';
import { RedRingTitle } from '../components/RedRingTitle';
import { ResourceBackdrop } from '../components/ResourceBackdrop';
import { resolveSportVisual } from '../lib/sportResources';
import { useData } from '../context/DataContext';

export function SportsPage({ onOpenLive }: { onOpenLive?: () => void } = {}) {
  const { sports } = useData();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sports;
    return sports.filter((s) =>
      [s.name, s.category, s.description, s.governing_body]
        .map((x) => String(x || '').toLowerCase())
        .some((x) => x.includes(q))
    );
  }, [sports, search]);

  return (
    <div className="page-shell">
    <LiveEventDecor onOpenLive={onOpenLive} />
    <div className="panel glass-card">
      <div className="panel-head">
        <RedRingTitle title="Sports catalogue" latencyMs={150} />
        <span className="muted">{filtered.length}</span>
      </div>
      <div className="panel-body">
        <div className="controls">
          <input
            placeholder="Search sports…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="card-list">
          {filtered.map((s) => {
            const vis = resolveSportVisual(s.name, s.slug);
            return (
              <article key={s.id} className="soft-card has-media-bg">
                <ResourceBackdrop
                  variant="card"
                  image={vis.image}
                  video={vis.video}
                  primaryColor={vis.primaryColor}
                  secondaryColor={vis.secondaryColor}
                />
                <h3>
                  {s.icon} {s.name}
                </h3>
              <p>{s.description}</p>
              <p style={{ marginTop: 8 }} className="muted">
                {s.category} · {s.team_or_individual} · {s.olympic ? 'Olympic' : 'Non-Olympic'} ·{' '}
                {s.governing_body}
              </p>
              </article>
            );
          })}
        </div>
      </div>
    </div>
    </div>
  );
}
