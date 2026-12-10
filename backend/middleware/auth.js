const jwt = require('jsonwebtoken');

function authOptional(req, _res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (token) {
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET || 'sports_world_dev_secret_change_me');
    } catch (_) {
      req.user = null;
    }
  }
  next();
}

function authRequired(req, res, next) {
  authOptional(req, res, () => {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    next();
  });
}

module.exports = { authOptional, authRequired };
