/**
 * Universal media URL classifier & embedder.
 * Supports HLS (.m3u8), MPEG-DASH (.mpd), WebRTC/WHEP, direct video/audio,
 * YouTube, Vimeo, Twitch, Kick, Facebook, Dailymotion, raw <iframe> tags, and generic HTTP/HTTPS URLs.
 */
export type MediaKind =
  | 'youtube'
  | 'vimeo'
  | 'twitch'
  | 'kick'
  | 'facebook'
  | 'dailymotion'
  | 'hls'
  | 'dash'
  | 'whep'
  | 'video'
  | 'audio'
  | 'iframe'
  | 'torrent'
  | 'unknown';

export function extractIframeSrc(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (/^<iframe/i.test(trimmed)) {
    const m = trimmed.match(/src\s*=\s*["']([^"']+)["']/i);
    return m ? m[1].trim() : '';
  }
  return trimmed;
}

export function classifyMediaUrl(raw: string): MediaKind {
  const u = extractIframeSrc(raw);
  if (!u) return 'unknown';
  if (/youtube\.com|youtu\.be|youtube-nocookie\.com|^soccer-search:/i.test(u)) return 'youtube';
  if (/vimeo\.com/i.test(u)) return 'vimeo';
  if (/twitch\.tv/i.test(u)) return 'twitch';
  if (/kick\.com/i.test(u)) return 'kick';
  if (/facebook\.com|fb\.watch/i.test(u)) return 'facebook';
  if (/dailymotion\.com|dai\.ly/i.test(u)) return 'dailymotion';
  if (/\/whep($|\?|\/)/i.test(u)) return 'whep';
  if (/\.m3u8($|\?)|\/hls\//i.test(u)) return 'hls';
  if (/\.mpd($|\?)/i.test(u)) return 'dash';
  if (/\.(mp3|aac|wav|flac|m4a)($|\?)/i.test(u)) return 'audio';
  if (/\.(mp4|webm|ogg|ogv|mov|mkv|m4v)($|\?)/i.test(u)) return 'video';
  if (/^magnet:|\.torrent($|\?)|youtorrent|webtorrent/i.test(u)) return 'torrent';
  if (/^https?:\/\//i.test(u) || /^\/\//.test(u)) return 'iframe';
  return 'unknown';
}

export function toEmbedUrl(raw: string): string {
  const u = extractIframeSrc(raw);
  if (!u) return '';
  const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';

  // Match-specific soccer search embed (unique per fixture — not Dec 5 reuse)
  if (/^soccer-search:/i.test(u) || /[?&]listType=search/i.test(u)) {
    let q = '';
    if (/^soccer-search:/i.test(u)) {
      q = decodeURIComponent(u.replace(/^soccer-search:/i, '').trim());
    } else {
      try {
        q = new URL(u).searchParams.get('list') || '';
      } catch {
        q = '';
      }
    }
    if (q) {
      return `https://www.youtube-nocookie.com/embed?listType=search&list=${encodeURIComponent(q)}&autoplay=1&mute=1`;
    }
  }

  // YouTube single video
  const yt =
    u.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/|live\/|shorts\/)|youtu\.be\/)([\w-]{6,})/i)?.[1] ||
    u.match(/[?&]v=([\w-]{6,})/i)?.[1];
  if (yt) {
    return `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&mute=1&rel=0&modestbranding=1&playsinline=1`;
  }

  // Vimeo
  const vm = u.match(/vimeo\.com\/(?:video\/)?(\d+)/i)?.[1];
  if (vm) return `https://player.vimeo.com/video/${vm}?autoplay=1&title=0&byline=0`;

  // Twitch
  const twCh = u.match(/twitch\.tv\/([A-Za-z0-9_]+)/i)?.[1];
  if (twCh && !/videos|clip/i.test(u)) {
    return `https://player.twitch.tv/?channel=${twCh}&parent=${host}&autoplay=true&muted=true`;
  }
  const twVid = u.match(/twitch\.tv\/videos\/(\d+)/i)?.[1];
  if (twVid) {
    return `https://player.twitch.tv/?video=${twVid}&parent=${host}&autoplay=true&muted=true`;
  }

  // Kick
  const kickCh = u.match(/kick\.com\/([A-Za-z0-9_-]+)/i)?.[1];
  if (kickCh) return `https://player.kick.com/${kickCh}`;

  // Facebook Live / Video
  if (/facebook\.com|fb\.watch/i.test(u) && !/plugins\/video\.php/i.test(u)) {
    return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(u)}&show_text=false&autoplay=true`;
  }

  // Dailymotion
  const dm = u.match(/(?:dailymotion\.com\/video\/|dai\.ly\/)([A-Za-z0-9]+)/i)?.[1];
  if (dm) return `https://www.dailymotion.com/embed/video/${dm}?autoplay=1`;

  return u;
}

export function isIframeEmbed(raw: string): boolean {
  const k = classifyMediaUrl(raw);
  return ['youtube', 'vimeo', 'twitch', 'kick', 'facebook', 'dailymotion', 'iframe'].includes(k);
}
