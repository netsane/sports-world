import React, { useMemo, useState } from 'react';
import { LiveEventDecor } from '../components/LiveEventDecor';
import { useData } from '../context/DataContext';
import type { Country } from '../types';

type SortKey = 'name' | 'region' | 'capital' | 'population' | 'timezone' | 'iso2' | 'subregion';

export function CountriesPage({ onOpenLive }: { onOpenLive?: () => void } = {}) {
  const { countries } = useData();
  const [search, setSearch] = useState('');
  const [region, setRegion] = useState('ALL');
  const [sort, setSort] = useState<SortKey>('name');
  const [asc, setAsc] = useState(true);
  const [selected, setSelected] = useState<Country | null>(null);

  const regions = useMemo(() => {
    const set = new Set<string>();
    countries.forEach((c) => { if (c.region) set.add(c.region); });
    return ['ALL', ...Array.from(set).sort()];
  }, [countries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = countries.filter((c) => {
      if (region !== 'ALL' && c.region !== region) return false;
      if (!q) return true;
      return [c.name, c.capital, c.iso2, c.iso3, c.subregion, c.timezone]
        .map((x) => String(x || '').toLowerCase())
        .some((x) => x.includes(q));
    });
    list = [...list].sort((a, b) => {
      if (sort === 'population') {
        const d = Number(a.population || 0) - Number(b.population || 0);
        return asc ? d : -d;
      }
      const as = String(a[sort] ?? '').toLowerCase();
      const bs = String(b[sort] ?? '').toLowerCase();
      if (as < bs) return asc ? -1 : 1;
      if (as > bs) return asc ? 1 : -1;
      return 0;
    });
    return list;
  }, [countries, search, region, sort, asc]);

  function toggle(key: SortKey) {
    if (sort === key) setAsc((v) => !v);
    else { setSort(key); setAsc(true); }
  }
  function lab(key: SortKey, label: string) {
    return sort === key ? `${label} ${asc ? '↑' : '↓'}` : label;
  }

  return (
    <>
      <LiveEventDecor onOpenLive={onOpenLive} title="Live board · while you browse countries" />
      <div className="panel glass-card">
        <div className="panel-head">
          <h2>Countries · full directory</h2>
          <span className="muted">{filtered.length} / {countries.length}</span>
        </div>
        <div className="panel-body">
          <div className="controls wrap">
            <input
              placeholder="Search country, capital, ISO, timezone…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select value={region} onChange={(e) => setRegion(e.target.value)}>
              {regions.map((r) => (
                <option key={r} value={r}>{r === 'ALL' ? 'All regions' : r}</option>
              ))}
            </select>
          </div>
          <div className="table-scroll mobile-table">
            <table>
              <thead>
                <tr>
                  <th>Flag</th>
                  <th><button type="button" className="th-btn" onClick={() => toggle('name')}>{lab('name', 'Name')}</button></th>
                  <th><button type="button" className="th-btn" onClick={() => toggle('iso2')}>{lab('iso2', 'ISO')}</button></th>
                  <th><button type="button" className="th-btn" onClick={() => toggle('region')}>{lab('region', 'Region')}</button></th>
                  <th><button type="button" className="th-btn" onClick={() => toggle('subregion')}>{lab('subregion', 'Subregion')}</button></th>
                  <th><button type="button" className="th-btn" onClick={() => toggle('capital')}>{lab('capital', 'Capital')}</button></th>
                  <th><button type="button" className="th-btn" onClick={() => toggle('population')}>{lab('population', 'Population')}</button></th>
                  <th><button type="button" className="th-btn" onClick={() => toggle('timezone')}>{lab('timezone', 'Timezone')}</button></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr
                    key={c.id || c.iso2}
                    className={selected?.iso2 === c.iso2 ? 'selected' : ''}
                    onClick={() => setSelected(c)}
                  >
                    <td style={{ fontSize: 20 }}>{c.flag_emoji}</td>
                    <td><strong>{c.name}</strong></td>
                    <td>{c.iso2}/{c.iso3 || '—'}</td>
                    <td>{c.region || '—'}</td>
                    <td>{c.subregion || '—'}</td>
                    <td>{c.capital || '—'}</td>
                    <td>{Number(c.population || 0).toLocaleString()}</td>
                    <td>{c.timezone || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {selected ? (
            <div className="country-detail glass-inset">
              <span style={{ fontSize: 28 }}>{selected.flag_emoji}</span>
              <div>
                <strong>{selected.name}</strong>
                <div className="muted">
                  Capital {selected.capital || '—'} · {selected.region} / {selected.subregion} · TZ {selected.timezone || '—'} · Pop{' '}
                  {Number(selected.population || 0).toLocaleString()}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
