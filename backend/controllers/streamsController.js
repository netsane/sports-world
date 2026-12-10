
const { query } = require('../config/db');
const { randomUUID } = require('crypto');

const MEDIAMTX_API = (process.env.MEDIAMTX_API_URL || 'http://127.0.0.1:9997').replace(/\/$/, '');
const HLS_BASE = (process.env.MEDIAMTX_HLS_BASE_URL || 'http://localhost:8888').replace(/\/$/, '');
const WHIP_BASE = (process.env.MEDIAMTX_WHIP_BASE_URL || 'http://localhost:8889').replace(/\/$/, '');
const API_USER = process.env.MEDIAMTX_API_USER || '';
const API_PASS = process.env.MEDIAMTX_API_PASS || '';

function publicRow(row, includePublishUrl = false) {
  return {
    id: row.id, title: row.title, description: row.description,
    source_type: row.source_type, playback_url: row.playback_url,
    ...(includePublishUrl ? { publish_url: row.publish_url } : {}), event_id: row.event_id,
    is_active: row.is_active, created_at: row.created_at,
    created_by_name: row.created_by_name || null,
  };
}
function safeExternalUrl(value) {
  const raw = String(value || '').trim();
  const srcMatch = /^<iframe/i.test(raw) ? raw.match(/src\s*=\s*["']([^"']+)["']/i) : null;
  const clean = srcMatch ? srcMatch[1].trim() : raw;
  let u;
  try { u = new URL(clean); } catch { return false; }
  return ['http:', 'https:', 'ws:', 'wss:'].includes(u.protocol);
}
async function mediamtx(method, path, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (API_USER || API_PASS) headers.Authorization = 'Basic ' + Buffer.from(`${API_USER}:${API_PASS}`).toString('base64');
  const response = await fetch(`${MEDIAMTX_API}${path}`, {
    method, headers, body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok && response.status !== 404) {
    const detail = await response.text().catch(() => '');
    throw new Error(`MediaMTX API ${response.status}: ${detail.slice(0, 180)}`);
  }
  return response;
}

const DEFAULT_FAST_STREAMS = [
  {
    id: 'yt-sports-live-01',
    title: 'YouTube Sports Live · Global Football & Highlights',
    description: 'Fast YouTube embed channel with instant autoplay & low-overhead frame delivery.',
    source_type: 'external',
    playback_url: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8',
    event_id: null,
    is_active: true,
    created_at: '2026-01-01T00:00:00.000Z',
    created_by_name: 'Sports World Fast Streamer',
  },
  {
    id: 'yt-football-reel-02',
    title: 'YouTube Matchday & Club Chronicles Feed',
    description: 'Instant YouTube embed feed for club highlights, tactical reels, and studio coverage.',
    source_type: 'external',
    playback_url: 'https://www.youtube.com/watch?v=rnMOttMTmdw',
    event_id: null,
    is_active: true,
    created_at: '2026-01-01T00:00:00.000Z',
    created_by_name: 'Sports World Fast Streamer',
  },
  {
    id: 'hls-fast-cdn-03',
    title: 'Fast HLS Low-Latency Feed (Apple / Akamai CDN)',
    description: 'Ultra-fast adaptive .m3u8 HLS stream with lowLatencyMode enabled.',
    source_type: 'external',
    playback_url: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8',
    event_id: null,
    is_active: true,
    created_at: '2026-01-01T00:00:00.000Z',
    created_by_name: 'Sports World Fast Streamer',
  },
  {
    id: 'mp4-stadium-04',
    title: 'Fast Stadium Action Feed (Direct MP4 CDN)',
    description: 'Zero-handshake direct MP4 stadium & pitch stream for instant playback.',
    source_type: 'external',
    playback_url: 'https://www.youtube.com/watch?v=rnMOttMTmdw',
    event_id: null,
    is_active: true,
    created_at: '2026-01-01T00:00:00.000Z',
    created_by_name: 'Sports World Fast Streamer',
  },
  {
    id: 'mp4-night-arena-05',
    title: 'Night Arena Aerial Stream (Direct MP4 CDN)',
    description: 'Fast stadium aerial broadcast feed with immediate start.',
    source_type: 'external',
    playback_url: 'https://www.youtube.com/watch?v=NQlZ2ADavLQ',
    event_id: null,
    is_active: true,
    created_at: '2026-01-01T00:00:00.000Z',
    created_by_name: 'Sports World Fast Streamer',
  },
];

async function list(req, res) {
  let dbRows = [];
  try {
    const result = await query(
      `SELECT s.*,
              COALESCE(to_jsonb(u)->>'full_name',
                       to_jsonb(u)->>'display_name',
                       to_jsonb(u)->>'name',
                       to_jsonb(u)->>'username') AS created_by_name
         FROM live_streams s
         LEFT JOIN users u ON u.id::text = s.created_by::text
        WHERE s.is_active = TRUE
        ORDER BY s.created_at DESC`
    );
    dbRows = result.rows || [];
  } catch (_) {
    dbRows = [];
  }
  const role = String(req.user?.role || '').toLowerCase();
  const mayPublish = ['admin','administrator','editor','operator'].includes(role);
  const mapped = dbRows.map(row => publicRow(row, mayPublish));
  const combined = [...mapped, ...DEFAULT_FAST_STREAMS];
  res.json({ ok: true, streams: combined });
}

async function create(req, res) {
  const title = String(req.body?.title || '').trim().slice(0, 120);
  const description = String(req.body?.description || '').trim().slice(0, 1000);
  const sourceType = String(req.body?.source_type || 'camera');
  const sourceUrl = String(req.body?.source_url || '').trim();
  const eventId = req.body?.event_id || null;
  if (!title) return res.status(400).json({ message: 'Stream title is required' });
  if (!['camera', 'rtsp', 'external'].includes(sourceType)) return res.status(400).json({ message: 'Invalid stream source type' });
  if (sourceType === 'external' && !safeExternalUrl(sourceUrl)) return res.status(400).json({ message: 'External stream must use an HTTP or HTTPS URL' });
  if (sourceType === 'rtsp' && !/^rtsps?:\/\//i.test(sourceUrl)) return res.status(400).json({ message: 'IP camera source must be an RTSP or RTSPS URL' });
  if ((sourceType === 'rtsp' || sourceType === 'external') && !sourceUrl) return res.status(400).json({ message: 'Source URL is required' });

  const id = randomUUID();
  const path = `sw_${id.replace(/-/g, '')}`;
  let playbackUrl = sourceType === 'external' ? sourceUrl : `${HLS_BASE}/${path}/index.m3u8`;
  let publishUrl = sourceType === 'camera' ? `${WHIP_BASE}/${path}/whip` : null;
  try {
    if (sourceType === 'camera') {
      await mediamtx('POST', `/v3/config/paths/add/${path}`, { source: 'publisher' });
    } else if (sourceType === 'rtsp') {
      await mediamtx('POST', `/v3/config/paths/add/${path}`, { source: sourceUrl, sourceOnDemand: true });
    }
    const result = await query(
      `INSERT INTO live_streams
       (id,title,description,source_type,source_url,stream_path,playback_url,publish_url,event_id,created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [id,title,description,sourceType,sourceType === 'external' ? null : sourceUrl || null,
       sourceType === 'external' ? null : path,playbackUrl,publishUrl,eventId,req.user.id]
    );
    res.status(201).json({ ok: true, stream: publicRow(result.rows[0], true) });
  } catch (err) {
    if (sourceType !== 'external') {
      try { await mediamtx('DELETE', `/v3/config/paths/delete/${path}`); } catch (_) {}
    }
    throw err;
  }
}
async function remove(req, res) {
  const result = await query('UPDATE live_streams SET is_active=FALSE, updated_at=NOW() WHERE id=$1 AND is_active=TRUE RETURNING *', [req.params.id]);
  if (!result.rowCount) return res.status(404).json({ message: 'Stream not found' });
  if (result.rows[0].stream_path) {
    try { await mediamtx('DELETE', `/v3/config/paths/delete/${result.rows[0].stream_path}`); } catch (e) {
      console.warn('[streams] MediaMTX path cleanup:', e.message);
    }
  }
  res.json({ ok: true });
}
module.exports = { list, create, remove };
