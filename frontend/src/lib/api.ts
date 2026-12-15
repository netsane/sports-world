import type { BootstrapPayload, User } from '../types';

/**
 * API base resolution:
 * 1) VITE_API_BASE_URL if set
 * 2) else relative `/api` (Vite proxy / same-origin deploy)
 *
 * Hard rules for browsers:
 * - Never call http:// from an https:// page (mixed content blocked)
 * - Never use private LAN hosts when the page is not on that LAN
 */
function resolveBase(): string {
  const raw = String(import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');
  if (!raw) return '/api';

  if (typeof window !== 'undefined') {
    const pageHttps = window.location.protocol === 'https:';
    const pageHost = window.location.hostname;

    // Mixed content: HTTPS page + HTTP API → relative /api
    if (pageHttps && /^http:\/\//i.test(raw)) {
      console.warn('[api] Ignoring insecure VITE_API_BASE_URL on HTTPS page; using /api');
      return '/api';
    }

    try {
      const u = new URL(raw, window.location.origin);
      const apiHost = u.hostname;
      const pageIsLan =
        /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.|localhost|127\.)/i.test(pageHost);
      // Never treat vercel.app as a live API host (static frontend → 405 on POST)
      if (/vercel\.app$/i.test(apiHost) || /vercel\.app$/i.test(pageHost)) {
        console.warn('[api] Vercel host has no Node API; using /api + offline login fallback');
        return '/api';
      }
      if (pageIsLan && /vercel\.app$/i.test(apiHost)) {
        return '/api';
      }
      const isPrivate =
        /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.|localhost|127\.)/i.test(apiHost);
      if (isPrivate && apiHost !== pageHost && pageHost !== 'localhost' && pageHost !== '127.0.0.1') {
        console.warn('[api] Ignoring unreachable LAN API host', apiHost, '→ /api');
        return '/api';
      }
    } catch {
      /* keep raw */
    }
  }
  return raw;
}

const BASE = resolveBase();

/** After consecutive failures, pause remote calls briefly to avoid console spam. */
let failCount = 0;
let pauseUntil = 0;

function token(): string {
  return localStorage.getItem('sw_token') || '';
}

export async function api<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  if (Date.now() < pauseUntil) {
    const err = new Error('API temporarily paused (backend unreachable)') as Error & {
      status?: number;
    };
    err.status = 0;
    throw err;
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  const t = token();
  if (t) headers.Authorization = `Bearer ${t}`;

  const url = path.startsWith('http') ? path : `${BASE}${path.startsWith('/') ? path : `/${path}`}`;

  // Guard absolute http URLs on https pages
  if (typeof window !== 'undefined' && window.location.protocol === 'https:' && /^http:\/\//i.test(url)) {
    const err = new Error('Blocked mixed-content API URL') as Error & { status?: number };
    err.status = 0;
    throw err;
  }

  const ctrl = new AbortController();
  const timeoutMs = 8000;
  const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      ...options,
      headers,
      body: options.body,
      credentials: 'include',
      signal: options.signal || ctrl.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      failCount += 1;
      if (failCount >= 2) pauseUntil = Date.now() + 45_000;
      // Soft 404: treat as empty payload so UI keeps local soccer board
      if (res.status === 404) {
        const err = new Error('Not found') as Error & { status?: number };
        err.status = 404;
        throw err;
      }
      const err = new Error(
        (data as { message?: string }).message || res.statusText || 'Request failed'
      ) as Error & { status?: number };
      err.status = res.status;
      throw err;
    }
    failCount = 0;
    pauseUntil = 0;
    return data as T;
  } catch (e) {
    failCount += 1;
    if (failCount >= 2) pauseUntil = Date.now() + 30_000;
    throw e;
  } finally {
    window.clearTimeout(timer);
  }
}

/** Demo accounts when API is offline (e.g. static Vercel host with no backend). */
const DEMO_USERS: Record<string, User> = {
  admin: {
    id: 'demo-admin',
    username: 'admin',
    role: 'admin',
    display_name: 'Admin',
  } as User,
  editor: {
    id: 'demo-editor',
    username: 'editor',
    role: 'editor',
    display_name: 'Editor',
  } as User,
  viewer: {
    id: 'demo-viewer',
    username: 'viewer',
    role: 'viewer',
    display_name: 'Viewer',
  } as User,
};

function isStaticVercelHost(): boolean {
  if (typeof window === 'undefined') return false;
  return /vercel\.app$/i.test(window.location.hostname);
}

function demoLogin(username: string, password: string): { token: string; user: User } | null {
  const u = username.trim().toLowerCase();
  const demo = DEMO_USERS[u];
  if (!demo || password !== 'password') return null;
  const token = `demo-${u}-${Date.now()}`;
  localStorage.setItem('sw_token', token);
  localStorage.setItem('sw_user', JSON.stringify(demo));
  return { token, user: demo };
}

export async function login(
  username: string,
  password: string
): Promise<{ token: string; user: User }> {
  // red-ring.vercel.app is static-only — never POST /api (avoids 405 noise)
  if (isStaticVercelHost()) {
    const offline = demoLogin(username, password);
    if (offline) return offline;
    throw new Error('Invalid demo credentials. Use admin / password');
  }

  try {
    const data = await api<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    if (data.token) localStorage.setItem('sw_token', data.token);
    if (data.user) localStorage.setItem('sw_user', JSON.stringify(data.user));
    return data;
  } catch (err) {
    const offline = demoLogin(username, password);
    if (offline) return offline;
    throw err;
  }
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

const EMPTY_PL: PlLivePayload = {
  league: 'ALL',
  source: 'offline',
  fetched_at: new Date().toISOString(),
  counts: { total: 0, live: 0, scheduled: 0, final: 0 },
  fixtures: [],
  live: [],
  message: 'Live league API offline — using local schedule',
};

function asPlPayload(res: unknown): PlLivePayload {
  if (!res || typeof res !== 'object') return { ...EMPTY_PL };
  const r = res as { ok?: boolean; data?: PlLivePayload } & Partial<PlLivePayload>;
  const data = (r.data && typeof r.data === 'object' ? r.data : r) as Partial<PlLivePayload>;
  return {
    league: data.league || 'ALL',
    league_code: data.league_code,
    available_leagues: data.available_leagues,
    source: data.source || 'api',
    fetched_at: data.fetched_at || new Date().toISOString(),
    counts: data.counts || { total: 0, live: 0, scheduled: 0, final: 0 },
    fixtures: Array.isArray(data.fixtures) ? data.fixtures : [],
    live: Array.isArray(data.live) ? data.live : [],
    message: data.message,
  };
}

export async function fetchPremierLeague(): Promise<PlLivePayload> {
  try {
    const res = await api<unknown>('/live/premier-league');
    return asPlPayload(res);
  } catch {
    return { ...EMPTY_PL, league: 'PL' };
  }
}

export async function fetchFootballLeagues(league = 'ALL'): Promise<PlLivePayload> {
  try {
    const res = await api<unknown>(
      `/live/leagues?league=${encodeURIComponent(league)}`
    );
    return asPlPayload(res);
  } catch {
    return { ...EMPTY_PL, league };
  }
}
