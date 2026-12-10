import React, { useEffect, useState } from 'react';

export function RedRingTitle({
  title,
  latencyMs = 145,
  live = true,
  as: Tag = 'h2',
}: {
  title: string;
  latencyMs?: number;
  live?: boolean;
  as?: 'h1' | 'h2' | 'h3';
}) {
  const [fracSec, setFracSec] = useState(() => ((latencyMs || 145) / 1000).toFixed(2));

  useEffect(() => {
    const baseSec = Math.max(0.04, (latencyMs || 145) / 1000);
    const id = window.setInterval(() => {
      const jitter = ((Date.now() % 37) - 18) * 0.001;
      const next = Math.max(0.03, baseSec + jitter);
      setFracSec(next.toFixed(2));
    }, 180);
    return () => window.clearInterval(id);
  }, [latencyMs]);

  return (
    <span className="red-ring-title-wrap">
      {live ? <span className="red-ring-badge" aria-hidden="true" /> : null}
      <Tag className="inside-red-ring-title">{title}</Tag>
      <span className="subsec-stream-pill" title="Fraction-of-a-second live stream sync">
        {fracSec}s stream
      </span>
    </span>
  );
}
