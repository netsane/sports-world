const { query } = require('../config/db');

async function safeRows(sql, params = []) {
  try {
    const r = await query(sql, params);
    return r.rows || [];
  } catch (err) {
    console.warn('[BOOTSTRAP] query fallback:', err.message);
    return [];
  }
}

async function bootstrap(_req, res) {
  const [countries, sports, clubs, festivals, events, news, media] = await Promise.all([
    safeRows('SELECT * FROM countries ORDER BY name'),
    safeRows('SELECT * FROM sports ORDER BY popularity_rank NULLS LAST, name'),
    safeRows(`SELECT cl.*, s.name AS sport_name, s.icon AS sport_icon, s.slug AS sport_slug,
            c.name AS country_name, c.flag_emoji, c.iso2 AS country_iso2
     FROM clubs cl
     LEFT JOIN sports s ON s.id = cl.sport_id
     LEFT JOIN countries c ON c.id = cl.country_id
     ORDER BY cl.stream_latency_ms ASC NULLS LAST, cl.name ASC`),
    safeRows(`SELECT f.*, s.name AS sport_name, s.icon AS sport_icon, s.slug AS sport_slug,
            c.name AS country_name, c.flag_emoji, c.iso2 AS country_iso2
     FROM festivals f
     LEFT JOIN sports s ON s.id = f.sport_id
     LEFT JOIN countries c ON c.id = f.country_id
     ORDER BY f.start_month NULLS LAST, f.name`),
    safeRows(`SELECT e.*, s.name AS sport_name, s.slug AS sport_slug, s.icon AS sport_icon,
            c.name AS country_name, c.flag_emoji, c.timezone, c.iso2 AS country_iso2
     FROM events e
     LEFT JOIN sports s ON s.id = e.sport_id
     LEFT JOIN countries c ON c.id = e.country_id
     ORDER BY e.starts_at ASC`),
    safeRows(`SELECT n.*, s.name AS sport_name, s.icon AS sport_icon,
            c.name AS country_name, c.flag_emoji
     FROM news n
     LEFT JOIN sports s ON s.id = n.sport_id
     LEFT JOIN countries c ON c.id = n.country_id
     ORDER BY n.published_at DESC`),
    safeRows(`SELECT m.*, s.name AS sport_name, s.icon AS sport_icon
     FROM media m LEFT JOIN sports s ON s.id = m.sport_id
     ORDER BY m.published_at DESC`),
  ]);

  res.json({
    ok: true,
    serverTime: new Date().toISOString(),
    sinceYear: 2002,
    counts: {
      countries: countries.length,
      sports: sports.length,
      clubs: clubs.length,
      festivals: festivals.length,
      events: events.length,
      news: news.length,
      media: media.length,
    },
    countries,
    sports,
    clubs,
    festivals,
    events,
    news,
    media,
  });
}

module.exports = { bootstrap };
