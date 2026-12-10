/**
 * Decorative live-event strip used on Countries / Sports / Festivals / News / Media.
 */
import React, { useEffect, useState } from 'react';
import { fetchFootballLeagues, type PlFixture } from '../lib/api';
import { useData } from '../context/DataContext';
import { ResourceBackdrop } from './ResourceBackdrop';
import { StatusBadge } from './StatusBadge';
import { resolveFixtureVisual, resolveSportVisual } from '../lib/sportResources';

type Props = {
  title?: string;
  onOpenLive?: () => void;
};

export function LiveEventDecor({ title = 'On air & today\'s board', onOpenLive }: Props) {
  const { events } = useData();
  const [fixtures, setFixtures] = useState<PlFixture[]>([]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const pl = await fetchFootballLeagues('ALL');
        if (alive) setFixtures(pl.fixtures || []);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const liveCatalog = events.filter((e) => e.status === 'Live').slice(0, 3);
  const board = fixtures.slice(0, 6);

  return (
    <section className="event-decor panel">
      <div className="panel-head">
        <h2>{title}</h2>
        {onOpenLive ? (
          <button type="button" className="ghost" onClick={onOpenLive}>
            Open Live TV
          </button>
        ) : null}
      </div>
      <div className="panel-body">
        <div className="event-decor-grid">
          {liveCatalog.map((e) => {
            const vis = resolveSportVisual(e.sport_name, e.title);
            return (
            <article key={e.id} className="match-card decor-card has-media-bg">
              <ResourceBackdrop variant="card" image={vis.image} video={vis.video} primaryColor={vis.primaryColor} secondaryColor={vis.secondaryColor} />
              <div className="meta">
                <StatusBadge status="Live" /> {e.sport_icon} {e.sport_name}
              </div>
              <div className="teams">
                {e.home_team} vs {e.away_team}
              </div>
              <div className="score">
                {e.home_score}:{e.away_score}
              </div>
            </article>
            );
          })}
          {board.map((f) => {
            const vis = resolveFixtureVisual(f);
            return (
            <article key={f.id} className="match-card decor-card has-media-bg">
              <ResourceBackdrop variant="card" image={vis.image} video={vis.video} crestLeft={f.home_logo} crestRight={f.away_logo} primaryColor={vis.primaryColor} secondaryColor={vis.secondaryColor} />
              <div className="meta">
                <StatusBadge status={f.status} /> {f.league || 'Football'} · {f.venue || 'Europe'}
              </div>
              <div className="teams">
                {f.home_short || f.home_team} vs {f.away_short || f.away_team}
              </div>
              <div className="score">
                {f.home_score ?? '–'}–{f.away_score ?? '–'}
              </div>
              {f.status_detail ? <div className="meta">{f.status_detail}</div> : null}
            </article>
            );
          })}
          {!liveCatalog.length && !board.length ? (
            <p className="muted">Live board will fill when fixtures or transmissions are active.</p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
