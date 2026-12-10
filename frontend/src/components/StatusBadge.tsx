import React from 'react';

export function StatusBadge({ status }: { status?: string }) {
  const value = String(status || 'Scheduled');
  const tone =
    value === 'Live' ? 'live' : value === 'Finished' ? 'finished' : 'scheduled';
  return <span className={`badge ${tone}`}>{value}</span>;
}
