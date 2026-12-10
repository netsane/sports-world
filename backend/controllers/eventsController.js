const { weekendFixtures, weekendStreams, weekendHighlights } = require('../seeders/seed');

exports.getSchedule = async (req, res) => {
  try {
    const { day } = req.query;
    const fixtures = day
      ? weekendFixtures.filter((item) => item.match_day.toLowerCase().includes(String(day).toLowerCase()))
      : weekendFixtures;
    res.json({ ok: true, count: fixtures.length, fixtures });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
};

exports.getStreams = async (req, res) => {
  try {
    res.json({ ok: true, count: weekendStreams.length, streams: weekendStreams });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
};

exports.getHighlights = async (req, res) => {
  try {
    const { tag } = req.query;
    const highlights = tag && tag !== 'All'
      ? weekendHighlights.filter((item) => item.tag.toLowerCase() === String(tag).toLowerCase())
      : weekendHighlights;
    res.json({ ok: true, count: highlights.length, highlights });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
};
