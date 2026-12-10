const { getLeagueLive, getPremierLeagueLive } = require('../services/liveFootball');

async function premierLeague(_req, res) {
  try {
    const data = await getPremierLeagueLive();
    res.json({ ok: true, data });
  } catch (err) {
    res.status(502).json({
      ok: false,
      message: err.message || 'Live football feed unavailable',
    });
  }
}

async function footballLeagues(req, res) {
  try {
    const league = req.query.league || 'ALL';
    const data = await getLeagueLive(league);
    res.json({ ok: true, data });
  } catch (err) {
    res.status(502).json({
      ok: false,
      message: err.message || 'Live football feed unavailable',
    });
  }
}

module.exports = { premierLeague, footballLeagues };
