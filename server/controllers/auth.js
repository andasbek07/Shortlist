import bcrypt from 'bcrypt';
import { fail } from '../middleware/errors.js';
import { startSession } from '../middleware/session.js';

function credentials(body) {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = body?.password;
  if (email.length > 254 || email.includes('\0') || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fail(400, 'Enter a valid email.');
  }
  if (typeof password !== 'string' || !password || Buffer.byteLength(password) > 72) {
    fail(400, 'Enter a password up to 72 bytes.');
  }
  return { email, password };
}

export async function register(req, res) {
  const { email, password } = credentials(req.body);
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  if (!name || name.includes('\0') || name.length > 60) fail(400, 'Name must have 1 to 60 characters.');
  if (password.length < 8) fail(400, 'Use at least 8 characters for the password.');
  const hash = await bcrypt.hash(password, 10);
  const result = await req.app.locals.db.query(
    'INSERT INTO users(name,email,password_hash) VALUES ($1,$2,$3) RETURNING id,name,email',
    [name, email, hash]);
  const user = result.rows[0];
  await startSession(req, res, user.id);
  res.status(201).json(user);
}

export async function login(req, res) {
  const { email, password } = credentials(req.body);
  const result = await req.app.locals.db.query(
    'SELECT id,name,email,password_hash FROM users WHERE email = $1', [email]);
  const account = result.rows[0];
  if (!account || !await bcrypt.compare(password, account.password_hash)) {
    fail(401, 'Invalid email or password.');
  }
  const { id, name } = account;
  await startSession(req, res, id);
  res.json({ id, name, email });
}

export async function logout(req, res) {
  await req.app.locals.db.query('DELETE FROM sessions WHERE token_hash = $1', [req.tokenHash]);
  res.clearCookie('sid');
  res.status(204).end();
}
