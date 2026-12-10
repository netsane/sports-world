import React, { useMemo, useState } from 'react';
import { LiveEventDecor } from '../components/LiveEventDecor';
import { LittleHighlightsSofts } from '../components/LittleHighlightsSofts';
import { RedRingTitle } from '../components/RedRingTitle';
import { ResourceBackdrop } from '../components/ResourceBackdrop';
import { useData } from '../context/DataContext';
import { isDirectVideoUrl, resolveSportVisual } from '../lib/sportResources';
import type { Club } from '../types';

function splitHistoryAndHighlights(bio?: string): { background: string; highlights: string } {
  const raw = String(bio || '').trim();
  if (!raw) {
    return {
      background: 'Club heritage and historical timeline recorded in the Sports World archive.',
      highlights: 'Continuous match & broadcast coverage from 2002 to present.',
    };
  }
  const idx = raw.indexOf('Highlights (2002–Present):');
  if (idx === -1) {
    return {
      background: raw,
      highlights: 'Tracked across seasons from 2002 through the current campaign.',
    };
  }
  return {
    background: raw.slice(0, idx).trim(),
    highlights: raw.slice(idx + 'Highlights (2002–Present):'.length).trim(),
  };
}

export function ClubsPage({ onOpenLive }: { onOpenLive?: () => void } = {}) {
  const { clubs, events, news } = useData();
  const [search, setSearch] = useState('');
  const [leagueFilter, setLeagueFilter] = useState('ALL');
  const [eraFilter, setEraFilter] = useState<'ALL' | '1800s' | 'EARLY_1900s' | 'LATER'>('ALL');
  const [selected, setSelected] = useState<Club | null>(null);

  const leagues = useMemo(() => {
    const s = new Set<string>();
    clubs.forEach((c) => {
      if (c.league_name) s.add(c.league_name);
    });
    return ['ALL', ...Array.from(s).sort()];
  }, [clubs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clubs.filter((c) => {
      if (leagueFilter !== 'ALL' && c.league_name !== leagueFilter) return false;
      const yr = Number(c.founded_year || 1900);
      if (eraFilter === '1800s' && yr >= 1900) return false;
      if (eraFilter === 'EARLY_1900s' && (yr < 1900 || yr > 1935)) return false;
      if (eraFilter === 'LATER' && yr <= 1935) return false;
      if (!q) return true;
      return [
        c.name,
        c.short_name,
        c.league_name,
        c.city,
        c.stadium_name,
        c.manager_name,
        c.nickname,
        c.country_name,
        c.honors_summary,
        c.bio,
      ]
        .map((x) => String(x || '').toLowerCase())
        .some((x) => x.includes(q));
    });
  }, [clubs, search, leagueFilter, eraFilter]);

  const activeClub = selected || filtered[0] || null;
  const activeSplit = splitHistoryAndHighlights(activeClub?.bio);

  return (
    <div className="page-shell">
      <LiveEventDecor onOpenLive={onOpenLive} />
      <LittleHighlightsSofts clubs={clubs} events={events} news={news} onOpenLive={onOpenLive} />

      {activeClub ? (
        <section className="panel glass-card has-media-bg">
          {(() => {
            const vis = resolveSportVisual(activeClub.sport_name || 'football', activeClub.slug);
            return (
              <ResourceBackdrop
                variant="card"
                image={activeClub.recent_photo_url || vis.image}
                video={isDirectVideoUrl(activeClub.recent_video_url) ? activeClub.recent_video_url : vis.video}
                crestLeft={activeClub.crest_url}
                primaryColor={activeClub.primary_color || vis.primaryColor}
                secondaryColor={activeClub.secondary_color || vis.secondaryColor}
              />
            );
          })()}
          <div className="panel-head">
            <RedRingTitle
              title={`${activeClub.name} · Historical Dossier`}
              latencyMs={activeClub.stream_latency_ms || 145}
            />
            <span className="muted">
              {activeClub.flag_emoji} {activeClub.country_name || ''} · Founded {activeClub.founded_year || '—'} · {activeClub.league_name || 'Club'}
            </span>
          </div>
          <div className="panel-body">
            <div className="club-dossier-header">
              {activeClub.crest_url ? (
                <img src={activeClub.crest_url} alt={activeClub.name} className="club-hero-crest" />
              ) : null}
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem' }}>
                  {activeClub.name} {activeClub.nickname ? `(${activeClub.nickname})` : ''}
                </h3>
                <p style={{ marginTop: 8 }}>
                  <strong>Past &amp; Historical Background:</strong> {activeSplit.background}
                </p>
                <p style={{ marginTop: 6 }}>
                  <strong>Little Highlights (2002–Present):</strong> {activeSplit.highlights}
                </p>
              </div>
            </div>
            <div className="kpi-grid" style={{ marginTop: 14, marginBottom: 0 }}>
              <div className="kpi">
                <div className="label">Stadium</div>
                <div className="value" style={{ fontSize: '1.05rem' }}>{activeClub.stadium_name || '—'}</div>
              </div>
              <div className="kpi">
                <div className="label">Capacity</div>
                <div className="value" style={{ fontSize: '1.05rem' }}>
                  {Number(activeClub.stadium_capacity || 0).toLocaleString()}
                </div>
              </div>
              <div className="kpi">
                <div className="label">Founded</div>
                <div className="value" style={{ fontSize: '1.05rem' }}>{activeClub.founded_year || '—'}</div>
              </div>
              <div className="kpi">
                <div className="label">Manager</div>
                <div className="value" style={{ fontSize: '1.05rem' }}>{activeClub.manager_name || '—'}</div>
              </div>
            </div>
            {activeClub.honors_summary ? (
              <p className="muted" style={{ marginTop: 12 }}>
                <strong>Major Honors &amp; Milestones:</strong> {activeClub.honors_summary}
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      <div className="panel glass-card">
        <div className="panel-head">
          <RedRingTitle title="Clubs Past & Historical Backgrounds" latencyMs={135} />
          <span className="muted">{filtered.length} clubs</span>
        </div>
        <div className="panel-body">
          <div className="filter-chips" style={{ marginBottom: 10 }}>
            {(
              [
                ['ALL', 'All Eras'],
                ['1800s', '1800s Origins'],
                ['EARLY_1900s', 'Early 1900s'],
                ['LATER', '1935–Present'],
              ] as const
            ).map(([code, label]) => (
              <button
                key={code}
                type="button"
                className={`filter-chip${eraFilter === code ? ' active' : ''}`}
                onClick={() => setEraFilter(code)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="controls wrap">
            <input
              placeholder="Search club, history, stadium, city, honors, manager…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select value={leagueFilter} onChange={(e) => setLeagueFilter(e.target.value)}>
              {leagues.map((l) => (
                <option key={l} value={l}>
                  {l === 'ALL' ? 'All leagues' : l}
                </option>
              ))}
            </select>
          </div>

          <div className="grid-2">
            {filtered.map((c) => {
              const vis = resolveSportVisual(c.sport_name || 'football', c.slug);
              const split = splitHistoryAndHighlights(c.bio);
              return (
                <article
                  key={c.id}
                  className={`soft-card has-media-bg club-card${activeClub?.id === c.id ? ' active' : ''}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelected(c)}
                >
                  <ResourceBackdrop
                    variant="card"
                    image={c.recent_photo_url || vis.image}
                    video={isDirectVideoUrl(c.recent_video_url) ? c.recent_video_url : vis.video}
                    crestLeft={c.crest_url}
                    primaryColor={c.primary_color || vis.primaryColor}
                    secondaryColor={c.secondary_color || vis.secondaryColor}
                  />
                  <div className="club-card-top">
                    {c.crest_url ? <img src={c.crest_url} alt="" className="club-card-crest" /> : null}
                    <div>
                      <RedRingTitle title={c.name} latencyMs={c.stream_latency_ms || 150} as="h3" />
                      <div className="muted" style={{ fontSize: 12 }}>
                        {c.flag_emoji} {c.league_name} · {c.city}, {c.country_name} · Est. {c.founded_year}
                      </div>
                    </div>
                  </div>
                  <p style={{ marginTop: 10, fontSize: 13 }}>
                    <strong>History:</strong> {split.background}
                  </p>
                  <p style={{ marginTop: 6, fontSize: 12 }}>
                    <strong>Little Highlights:</strong> {split.highlights}
                  </p>
                  <div className="club-meta-grid">
                    <span><strong>Stadium:</strong> {c.stadium_name} ({Number(c.stadium_capacity || 0).toLocaleString()})</span>
                    <span><strong>Manager:</strong> {c.manager_name}</span>
                    <span><strong>Founded:</strong> {c.founded_year}</span>
                    <span><strong>Nickname:</strong> {c.nickname}</span>
                  </div>
                  <div className="muted" style={{ marginTop: 8, fontSize: 12 }}>
                    <strong>Honors:</strong> {c.honors_summary}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
