import React from 'react';

export function KpiGrid({
  items,
}: {
  items: { label: string; value: React.ReactNode; accent?: boolean }[];
}) {
  return (
    <div className="kpi-grid">
      {items.map((item) => (
        <div className="kpi" key={item.label}>
          <label>{item.label}</label>
          <strong style={item.accent ? { color: 'var(--rose)' } : undefined}>
            {item.value}
          </strong>
        </div>
      ))}
    </div>
  );
}
