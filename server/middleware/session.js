import { createHash, randomBytes } from 'node:crypto';
import { parse } from 'cookie';
import { fail } from './errors.js';

const digest = token => createHash('sha256').update(token).digest('hex');
const lifetime = 8 * 60 * 60 * 1000;

export async function startSession(req, res, userId) {
  const token = randomBytes(32).toString('hex');
  const db = req.app.locals.db;
  await db.query('DELETE FROM sessions WHERE expires_at <= now()');
  await db.query('INSERT INTO sessions(token_hash, user_id, expires_at) VALUES ($1,$2,$3)',
    [digest(token), userId, new Date(Date.now() + lifetime)]);
  res.cookie('sid', token, { httpOnly: true, sameSite: 'strict', secure: req.secure, maxAge: lifetime });
}

export async function requireSession(req, res, next) {
  const { sid } = parse(req.headers.cookie || '');
  if (!sid) fail(401, 'Sign in to continue.');
  req.tokenHash = digest(sid);
  const result = await req.app.locals.db.query(`
    SELECT u.id, u.name, u.email
    FROM users u JOIN sessions s ON u.id = s.user_id
    WHERE s.token_hash = $1 AND s.expires_at > now()`, [req.tokenHash]);
  if (!result.rowCount) fail(401, 'Session expired. Please sign in again.');
  req.user = result.rows[0];
  next();
}
