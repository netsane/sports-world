const express = require('express');
const { authRequired } = require('../middleware/auth');
const authController = require('../controllers/authController');
const bootstrapController = require('../controllers/bootstrapController');
const catalogController = require('../controllers/catalogController');
const eventsController = require('../controllers/eventsController');
const liveController = require('../controllers/liveController');
const streamsController = require('../controllers/streamsController');

const router = express.Router();

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

router.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'sports-world-api',
    version: '1.0.0',
    time: new Date().toISOString(),
  });
});

router.get('/', (_req, res) => {
  res.json({
    name: 'Sports World API',
    version: '1.0.0',
    endpoints: [
      'GET /api/health',
      'POST /api/auth/login',
      'GET /api/bootstrap',
      'GET /api/countries|sports|festivals|events|events/live|news|media',
      'POST|PUT /api/events (auth)',
    ],
  });
});

router.post('/auth/login', asyncHandler(authController.login));
router.get('/bootstrap', asyncHandler(bootstrapController.bootstrap));

router.get('/countries', asyncHandler(catalogController.listCountries));
router.get('/sports', asyncHandler(catalogController.listSports));
router.get('/clubs', asyncHandler(catalogController.listClubs));
router.get('/festivals', asyncHandler(catalogController.listFestivals));
router.get('/news', asyncHandler(catalogController.listNews));
router.get('/media', asyncHandler(catalogController.listMedia));

router.get('/events', asyncHandler(eventsController.listEvents));
router.get('/events/live', asyncHandler(eventsController.listLive));
router.post('/events', authRequired, asyncHandler(eventsController.createEvent));
router.put('/events/:id', authRequired, asyncHandler(eventsController.updateEvent));

/** Live real-world feeds (Premier League + odds) — public read */
router.get('/live/premier-league', asyncHandler(liveController.premierLeague));
router.get('/live/football', asyncHandler(liveController.footballLeagues));
router.get('/live/leagues', asyncHandler(liveController.footballLeagues));

// Live video streams: public viewing, authenticated operator publishing/management.
router.get('/streams', asyncHandler(streamsController.list));
router.post('/streams', authRequired, asyncHandler((req, res) => {
  if (!['admin', 'administrator', 'editor', 'operator'].includes(String(req.user.role || '').toLowerCase())) {
    return res.status(403).json({ message: 'Only administrators, editors, and authorized operators can create streams' });
  }
  return streamsController.create(req, res);
}));
router.delete('/streams/:id', authRequired, asyncHandler((req, res) => {
  if (!['admin', 'administrator', 'editor', 'operator'].includes(String(req.user.role || '').toLowerCase())) {
    return res.status(403).json({ message: 'Only administrators, editors, and authorized operators can stop streams' });
  }
  return streamsController.remove(req, res);
}));

module.exports = router;
