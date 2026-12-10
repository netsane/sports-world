import React from 'react';
import { LiveEventDecor } from '../components/LiveEventDecor';
import { RedRingTitle } from '../components/RedRingTitle';
import { ResourceBackdrop } from '../components/ResourceBackdrop';
import { resolveSportVisual } from '../lib/sportResources';
import { useData } from '../context/DataContext';
import { fmtDateTime } from '../lib/format';

export function NewsPage({ onOpenLive }: { onOpenLive?: () => void } = {}) {
  const { news } = useData();

  return (
    <div className="page-shell">
    <LiveEventDecor onOpenLive={onOpenLive} />
    <div className="panel glass-card">
      <div className="panel-head">
        <RedRingTitle title="News & updates" latencyMs={160} />
        <span className="muted">{news.length}</span>
      </div>
      <div className="panel-body card-list">
        {news.map((n) => {
          const vis = resolveSportVisual(n.sport_name, n.title);
          return (
          <article key={n.id} className="soft-card has-media-bg">
            <ResourceBackdrop
              variant="card"
              image={n.cover_image || vis.image}
              video={vis.video}
              primaryColor={vis.primaryColor}
              secondaryColor={vis.secondaryColor}
            />
            <h3>
              {n.featured ? '★ ' : ''}
              {n.title}
            </h3>
            <p>{n.body}</p>
            <p style={{ marginTop: 8 }} className="muted">
              {n.flag_emoji} {n.country_name} · {n.sport_name} · {fmtDateTime(n.published_at)} ·{' '}
              {n.source}
            </p>
          </article>
          );
        })}
      </div>
    </div>
    </div>
  );
}
