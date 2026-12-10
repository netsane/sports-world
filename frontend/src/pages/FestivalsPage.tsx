import React, { useMemo, useState } from 'react';
import { LiveEventDecor } from '../components/LiveEventDecor';
import { DataTable } from '../components/DataTable';
import { useData } from '../context/DataContext';

export function FestivalsPage({ onOpenLive }: { onOpenLive?: () => void } = {}) {
  const { festivals, sports } = useData();
  const [search, setSearch] = useState('');
  const [sportFilter, setSportFilter] = useState('ALL');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return festivals.filter((f) => {
      if (sportFilter !== 'ALL' && String(f.sport_name) !== sportFilter) return false;
      if (!q) return true;
      return [f.name, f.city, f.country_name, f.sport_name, f.description]
        .map((x) => String(x || '').toLowerCase())
        .some((x) => x.includes(q));
    });
  }, [festivals, search, sportFilter]);

  return (
    <div className="page-shell">
    <LiveEventDecor onOpenLive={onOpenLive} />
    <div className="panel glass-card">
      <div className="panel-head">
        <h2>Sport festivals</h2>
        <span className="muted">{filtered.length}</span>
      </div>
      <div className="panel-body">
        <div className="controls">
          <input
            placeholder="Search festivals…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={sportFilter} onChange={(e) => setSportFilter(e.target.value)}>
            <option value="ALL">All sports</option>
            {sports.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <DataTable
          headers={['Festival', 'Sport', 'Country', 'City', 'Season', 'Months', 'About']}
          rows={filtered.map((f) => [
            f.name,
            `${f.sport_icon || ''} ${f.sport_name || ''}`.trim(),
            `${f.flag_emoji || ''} ${f.country_name || ''}`.trim(),
            f.city || '—',
            f.season || '—',
            `${f.start_month ?? '—'}–${f.end_month ?? '—'}`,
            f.description || '',
          ])}
        />
      </div>
    </div>
    </div>
  );
}
