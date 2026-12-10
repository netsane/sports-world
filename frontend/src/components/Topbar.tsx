import React from 'react';
import { RedRingTitle } from './RedRingTitle';
import type { Tab, User } from '../types';

const TABS: { id: Tab; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'live', label: 'Live TV' },
  { id: 'clubs', label: 'Clubs' },
  { id: 'countries', label: 'Countries' },
  { id: 'sports', label: 'Sports' },
  { id: 'festivals', label: 'Festivals' },
  { id: 'news', label: 'News' },
  { id: 'media', label: 'Media' },
];

export function Topbar({
  user,
  tab,
  now,
  onTab,
  onLogout,
}: {
  user: User;
  tab: Tab;
  now: number;
  onTab: (t: Tab) => void;
  onLogout: () => void;
}) {
  return (
    <header className="topbar">
      <div className="brand">
        <strong>Sports World</strong>
        <RedRingTitle title="RED RING" latencyMs={110} as="span" />
      </div>
      <nav className="nav" aria-label="Primary">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={tab === item.id ? 'active' : ''}
            onClick={() => onTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>
      <div className="user-chip">
        <span className="clock">{new Date(now).toLocaleTimeString()}</span>
        <span>
          {user.full_name || user.username} · {user.role}
        </span>
        <button type="button" onClick={onLogout}>
          Logout
        </button>
      </div>
    </header>
  );
}
