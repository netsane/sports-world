import React, { useState } from 'react';
import { login } from '../lib/api';
import type { User } from '../types';

export function LoginForm({ onSuccess }: { onSuccess: (user: User) => void }) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('password');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data = await login(username.trim(), password);
      onSuccess(data.user);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={handleSubmit}>
        <h1>Sports World</h1>
        <p>
          Global arena for countries, sports, festivals, live time-sync
          fixtures, playback, and news.
        </p>
        <label htmlFor="username">Username</label>
        <input
          id="username"
          autoComplete="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error ? <div className="error">{error}</div> : null}
        <button type="submit" disabled={busy}>
          {busy ? 'Signing in…' : 'Enter Arena'}
        </button>
        <p className="muted" style={{ marginTop: 12, fontSize: 12 }}>
          Demo: <code>admin</code> / <code>editor</code> / <code>viewer</code> — password{' '}
          <code>password</code>
          <br />
          Works on Vercel (red-ring) offline and with local API on :4001.
        </p>
      </form>
    </div>
  );
}
