import type { BootstrapPayload, User } from '../types';

/**
 * Default to relative /api so Vite's proxy handles the backend (no CORS on LAN).
 * Set VITE_API_BASE_URL only when the frontend is deployed separately from the API.
 * Example: VITE_API_BASE_URL=http://192.168.1.112:4001/api
 */
const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '/api';

function token(): string {
  return localStorage.getItem('sw_token') || '';
}

export async function api<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  const t = token();
  if (t) headers.Authorization = `Bearer ${t}`;

  const url = path.startsWith('http') ? path : `${BASE}${path.startsWith('/') ? path : `/${path}`}`;

  const res = await fetch(url, {
    ...options,
    headers,
    body: options.body,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(
      (data as { message?: string }).message || res.statusText || 'Request failed'
    ) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export async function login(
  username: string,
  password: string
): Promise<{ token: string; user: User }> {
  const data = await api<{ token: string; user: User }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  if (data.token) localStorage.setItem('sw_token', data.token);
  if (data.user) localStorage.setItem('sw_user', JSON.stringify(data.user));
  return data;
}

export function logout(): void {
  localStorage.removeItem('sw_token');
  localStorage.removeItem('sw_user');
}

export function currentUser(): User | null {
  try {
    return JSON.parse(localStorage.getItem('sw_user') || 'null');
  } catch {
    return null;
  }
}

export async function bootstrap(): Promise<BootstrapPayload> {
  return api<BootstrapPayload>('/bootstrap');
}

export type PlOdds = {
  bookmaker?: string;
  home?: number | null;
  draw?: number | null;
  away?: number | null;
  last_update?: string | null;
  indicative?: boolean;
};

export type PlFixture = {
  id: string;
  league: string;
  league_code?: string;
  home_team: string;
  away_team: string;
  home_short?: string;
  away_short?: string;
  home_logo?: string | null;
  away_logo?: string | null;
  home_color?: string;
  away_color?: string;
  backdrop_image?: string | null;
  backdrop_video?: string | null;
  recent_photos?: string[];
  recent_videos?: string[];
  home_score: number | null;
  away_score: number | null;
  status: string;
  status_detail?: string;
  starts_at: string | null;
  venue?: string;
  timezone?: string;
  odds?: PlOdds | null;
};

export type PlLivePayload = {
  league: string;
  league_code?: string;
  available_leagues?: { code: string; name: string }[];
  source: string;
  fetched_at: string;
  counts: { total: number; live: number; scheduled: number; final: number };
  fixtures: PlFixture[];
  live: PlFixture[];
  message?: string;
};

export async function fetchPremierLeague(): Promise<PlLivePayload> {
  const res = await api<{ ok: boolean; data: PlLivePayload }>('/live/premier-league');
  return res.data;
}

export async function fetchFootballLeagues(league = 'ALL'): Promise<PlLivePayload> {
  const res = await api<{ ok: boolean; data: PlLivePayload }>(
    `/live/leagues?league=${encodeURIComponent(league)}`
  );
  return res.data;
}
