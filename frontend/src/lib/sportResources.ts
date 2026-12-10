import type { PlFixture } from './api';

export type VisualBackdrop = {
  image?: string;
  video?: string;
  primaryColor?: string;
  secondaryColor?: string;
  label?: string;
};

const SPORT_GALLERY: Record<string, { photos: string[]; videos: string[]; colors: [string, string] }> = {
  football: {
    photos: [
      'https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1600&q=80',
      'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=1600&q=80',
      'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1600&q=80',
      'https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?auto=format&fit=crop&w=1600&q=80',
    ],
    videos: [
      'https://www.youtube.com/watch?v=rnMOttMTmdw',
      'https://www.youtube.com/watch?v=NQlZ2ADavLQ',
    ],
    colors: ['#0f2942', '#0284c7'],
  },
  soccer: {
    photos: [
      'https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1600&q=80',
      'https://images.unsplash.com/photo-1489944440615-453fc2b6a9a9?auto=format&fit=crop&w=1600&q=80',
    ],
    videos: [
      'https://www.youtube.com/watch?v=rnMOttMTmdw',
    ],
    colors: ['#0f2942', '#0284c7'],
  },
  basketball: {
    photos: [
      'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=1600&q=80',
      'https://images.unsplash.com/photo-1504450758481-7338eba7524a?auto=format&fit=crop&w=1600&q=80',
    ],
    videos: [
      'https://www.youtube.com/watch?v=rnMOttMTmdw',
    ],
    colors: ['#3b1708', '#ea580c'],
  },
  tennis: {
    photos: [
      'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?auto=format&fit=crop&w=1600&q=80',
      'https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?auto=format&fit=crop&w=1600&q=80',
    ],
    videos: [
      'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8',
    ],
    colors: ['#063b27', '#10b981'],
  },
  athletics: {
    photos: [
      'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1600&q=80',
      'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=1600&q=80',
    ],
    videos: [
      'https://www.youtube.com/watch?v=rnMOttMTmdw',
    ],
    colors: ['#3f111d', '#e11d48'],
  },
  motorsport: {
    photos: [
      'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=1600&q=80',
      'https://images.unsplash.com/photo-1541443131876-44b03de101c5?auto=format&fit=crop&w=1600&q=80',
    ],
    videos: [
      'https://www.youtube.com/watch?v=NQlZ2ADavLQ',
    ],
    colors: ['#18181b', '#dc2626'],
  },
  swimming: {
    photos: [
      'https://images.unsplash.com/photo-1530549387789-4c1017266635?auto=format&fit=crop&w=1600&q=80',
    ],
    videos: [
      'https://www.youtube.com/watch?v=rnMOttMTmdw',
    ],
    colors: ['#083344', '#06b6d4'],
  },
  cycling: {
    photos: [
      'https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=1600&q=80',
    ],
    videos: [],
    colors: ['#1e293b', '#eab308'],
  },
  cricket: {
    photos: [
      'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1600&q=80',
    ],
    videos: [],
    colors: ['#064e3b', '#22c55e'],
  },
  rugby: {
    photos: [
      'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1600&q=80',
    ],
    videos: [],
    colors: ['#1e1b4b', '#4f46e5'],
  },
  boxing: {
    photos: [
      'https://images.unsplash.com/photo-1549719386-74dfcbf7dbed?auto=format&fit=crop&w=1600&q=80',
    ],
    videos: [],
    colors: ['#271017', '#be123c'],
  },
  camel: {
    photos: [
      'https://images.unsplash.com/photo-1542401886-65d6c61db217?auto=format&fit=crop&w=1600&q=80',
      'https://images.unsplash.com/photo-1509316785289-025f5b846b35?auto=format&fit=crop&w=1600&q=80',
    ],
    videos: [],
    colors: ['#451a03', '#d97706'],
  },
  default: {
    photos: [
      'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1600&q=80',
      'https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1600&q=80',
      'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1600&q=80',
      'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=1600&q=80',
    ],
    videos: [
      'https://www.youtube.com/watch?v=NQlZ2ADavLQ',
      'https://www.youtube.com/watch?v=rnMOttMTmdw',
    ],
    colors: ['#09192f', '#0284c7'],
  },
};

function hashIndex(seed: string, len: number): number {
  if (!len) return 0;
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return h % len;
}

export function resolveSportVisual(sportOrClub?: string, seed = ''): VisualBackdrop {
  const key = String(sportOrClub || '').toLowerCase();
  let bucket = SPORT_GALLERY.default;
  for (const [k, val] of Object.entries(SPORT_GALLERY)) {
    if (k !== 'default' && key.includes(k)) {
      bucket = val;
      break;
    }
  }
  const idx = hashIndex(`${key}:${seed}`, bucket.photos.length);
  const vIdx = bucket.videos.length ? hashIndex(`${key}:${seed}`, bucket.videos.length) : 0;
  return {
    image: bucket.photos[idx],
    video: bucket.videos[vIdx],
    primaryColor: bucket.colors[0],
    secondaryColor: bucket.colors[1],
    label: sportOrClub || 'Sports World',
  };
}

export function resolveFixtureVisual(f: PlFixture): VisualBackdrop {
  const fallback = resolveSportVisual(f.league || f.sport || 'football', `${f.home_team}-${f.away_team}`);
  return {
    image: f.backdrop_image || fallback.image,
    video: f.backdrop_video || fallback.video,
    primaryColor: f.home_color || fallback.primaryColor,
    secondaryColor: f.away_color || fallback.secondaryColor,
    label: `${f.home_team} vs ${f.away_team}`,
  };
}

export function isDirectVideoUrl(url?: string | null): boolean {
  if (!url) return false;
  return /\.(mp4|webm|ogg|mov|m4v)(\?|$)/i.test(url);
}
