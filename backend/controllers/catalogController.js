const { query } = require('../config/db');

function ok(res, data, extra = {}) {
  return res.json({ ok: true, ...extra, data });
}

async function listCountries(req, res) {
  const qtext = String(req.query.q || '').trim();
  const region = String(req.query.region || '').trim();
  const params = [];
  let sql = 'SELECT * FROM countries WHERE 1=1';
  if (qtext) {
    params.push(`%${qtext}%`);
    sql += ` AND (name ILIKE $${params.length} OR capital ILIKE $${params.length} OR iso2 ILIKE $${params.length} OR iso3 ILIKE $${params.length})`;
  }
  if (region) {
    params.push(region);
    sql += ` AND region = $${params.length}`;
  }
  sql += ' ORDER BY name';
  const result = await query(sql, params);
  return ok(res, result.rows, { count: result.rows.length });
}

async function listSports(req, res) {
  const qtext = String(req.query.q || '').trim();
  const params = [];
  let sql = 'SELECT * FROM sports WHERE 1=1';
  if (qtext) {
    params.push(`%${qtext}%`);
    sql += ` AND (name ILIKE $${params.length} OR category ILIKE $${params.length} OR description ILIKE $${params.length})`;
  }
  sql += ' ORDER BY popularity_rank NULLS LAST, name';
  const result = await query(sql, params);
  return ok(res, result.rows, { count: result.rows.length });
}

async function listFestivals(_req, res) {
  const result = await query(`
    SELECT f.*, s.name AS sport_name, s.icon AS sport_icon,
           c.name AS country_name, c.flag_emoji
    FROM festivals f
    LEFT JOIN sports s ON s.id = f.sport_id
    LEFT JOIN countries c ON c.id = f.country_id
    ORDER BY f.start_month NULLS LAST, f.name`);
  return ok(res, result.rows, { count: result.rows.length });
}

async function listNews(_req, res) {
  const result = await query(`
    SELECT n.*, s.name AS sport_name, c.name AS country_name, c.flag_emoji
    FROM news n
    LEFT JOIN sports s ON s.id = n.sport_id
    LEFT JOIN countries c ON c.id = n.country_id
    ORDER BY n.published_at DESC`);
  return ok(res, result.rows, { count: result.rows.length });
}

async function listClubs(req, res) {
  const qtext = String(req.query.q || '').trim();
  const league = String(req.query.league || '').trim();
  const params = [];
  let sql = `
    SELECT cl.*, s.name AS sport_name, s.icon AS sport_icon, s.slug AS sport_slug,
           c.name AS country_name, c.flag_emoji, c.iso2 AS country_iso2
    FROM clubs cl
    LEFT JOIN sports s ON s.id = cl.sport_id
    LEFT JOIN countries c ON c.id = cl.country_id
    WHERE 1=1`;
  if (qtext) {
    params.push(`%${qtext}%`);
    sql += ` AND (cl.name ILIKE $${params.length} OR cl.short_name ILIKE $${params.length} OR cl.city ILIKE $${params.length} OR cl.stadium_name ILIKE $${params.length} OR cl.league_name ILIKE $${params.length} OR cl.manager_name ILIKE $${params.length})`;
  }
  if (league && league !== 'ALL') {
    params.push(league);
    sql += ` AND (cl.league_code = $${params.length} OR cl.league_name ILIKE $${params.length})`;
  }
  sql += ' ORDER BY cl.stream_latency_ms ASC, cl.name ASC';
  const result = await query(sql, params);
  return ok(res, result.rows, { count: result.rows.length });
}

async function listMedia(_req, res) {
  const result = await query(`
    SELECT m.*, s.name AS sport_name, s.icon AS sport_icon
    FROM media m
    LEFT JOIN sports s ON s.id = m.sport_id
    ORDER BY m.published_at DESC`);
  return ok(res, result.rows, { count: result.rows.length });
}

module.exports = {
  listCountries,
  listSports,
  listFestivals,
  listNews,
  listClubs,
  listMedia,
};
