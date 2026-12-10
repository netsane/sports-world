const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'sports_world_dev_secret_change_me';

async function login(req, res) {
  const username = String(req.body?.username || '').trim();
  const password = String(req.body?.password || '');
  if (!username || !password) {
    return res.status(400).json({ ok: false, message: 'Username and password are required' });
  }
  const result = await query('SELECT * FROM users WHERE username = $1 LIMIT 1', [username]);
  const user = result.rows[0];
  if (!user) return res.status(401).json({ ok: false, message: 'Invalid username or password' });
  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) return res.status(401).json({ ok: false, message: 'Invalid username or password' });
  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
  return res.json({
    ok: true,
    token,
    user: {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      role: user.role,
    },
  });
}

module.exports = { login };
