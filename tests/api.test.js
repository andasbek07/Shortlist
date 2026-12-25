import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { createApp } from '../server/app.js';

let db, cluster, server, base;
const originalDir = process.cwd();
const temp = mkdtempSync(join(tmpdir(), 'shortlist-test-'));
const sample = { company: "O'Neil", role: 'Data intern', location: 'Almaty', stage: 'Saved' };
const demo = { email: 'demo@shortlist.test', password: 'Shortlist26!' };

before(async () => {
  // Use a disposable PostgreSQL cluster. Ignore the developer's database and .env.
  process.chdir(temp);
  process.env.DATABASE_URL = '';
  process.env.PG_LOCAL_PORT = '55433';
  const { openDatabase } = await import('../server/db/database.js');
  ({ db, cluster } = await openDatabase());
  server = createApp(db, true).listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port + '/api';
});

after(async () => {
  server?.close();
  await db?.end();
  await cluster?.stop();
  process.chdir(originalDir);
  rmSync(temp, { recursive: true, force: true, maxRetries: 4 });
});

async function request(method, path, expected, cookie = '', data) {
  const response = await fetch(base + path, {
    method, headers: { cookie, 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  const body = response.status === 204 ? null : await response.json();
  assert.equal(response.status, expected, method + ' ' + path + ': ' + JSON.stringify(body));
  if (expected >= 400) assert.equal(typeof body.error, 'string');
  assert.ok(!JSON.stringify(body).includes('password_hash'));
  const header = response.headers.get('set-cookie');
  return { body, cookie: header?.split(';')[0], header };
}

async function register(email) {
  return request('POST', '/auth/register', 201, '', { name: 'Student', email, password: 'test-password' });
}

test('health and sample data are available', async () => {
  await request('GET', '/health', 200);
  const { cookie } = await request('POST', '/auth/login', 200, '', demo);
  const { body } = await request('GET', '/applications', 200, cookie);
  assert.equal(body.length, 10);
});

test('protected routes return 401 without a session', async () => {
  await request('GET', '/applications', 401);
  await request('GET', '/auth/me', 401, 'sid=missing');
});

test('invalid credentials return 401 and malformed registration returns 400', async () => {
  await request('POST', '/auth/login', 401, '', { ...demo, password: 'incorrect' });
  await request('POST', '/auth/register', 400, '', { ...demo, email: 'invalid' });
  await request('POST', '/auth/register', 400, '', { ...demo, name: 'a\0b' });
  await request('POST', '/auth/register', 400, '', { ...demo, name: 'A', password: 'short' });
});

test('bcrypt, cookie flags, unique email and revocable session', async () => {
  const { cookie, body, header } = await register('One@Example.test');
  assert.match(header, /HttpOnly/);
  assert.match(header, /SameSite=Strict/i);
  const row = await db.query('SELECT password_hash FROM users WHERE id=$1', [body.id]);
  assert.match(row.rows[0].password_hash, /^\$2b\$/);
  assert.equal(body.email, 'one@example.test');
  await request('GET', '/auth/me', 200, cookie);
  await request('POST', '/auth/register', 409, '', { ...demo, name: 'Test', email: body.email });
  await request('POST', '/auth/logout', 204, cookie);
  await request('GET', '/auth/me', 401, cookie);
});

test('full CRUD, quotes in company names and user-scoped duplicate check', async () => {
  const { cookie } = await register('crud@example.test');
  const { body } = await request('POST', '/applications', 201, cookie, sample);
  const path = '/applications/' + body.id;
  assert.equal((await request('GET', path, 200, cookie)).body.company, sample.company);
  await request('POST', '/applications', 409, cookie, { ...sample, company: "O'NEIL" });
  const edited = { ...sample, stage: 'Interview', next_step: 'Meet', due_date: '2028-02-29' };
  await request('PUT', path, 200, cookie, edited);
  const list = await request('GET', '/applications', 200, cookie);
  assert.equal(list.body[0].stage, 'Interview');
  assert.equal(list.body[0].due_date, edited.due_date);
  await request('DELETE', path, 204, cookie);
  await request('GET', path, 404, cookie);
});

test('a second account cannot see, change or delete another user’s record', async () => {
  const owner = await register('owner@example.test');
  const other = await register('other@example.test');
  const { body } = await request('POST', '/applications', 201, owner.cookie, sample);
  const path = '/applications/' + body.id;
  assert.deepEqual((await request('GET', '/applications', 200, other.cookie)).body, []);
  await request('GET', path, 403, other.cookie);
  await request('PUT', path, 403, other.cookie, sample);
  await request('DELETE', path, 403, other.cookie);
  await request('POST', '/applications', 201, other.cookie, sample);
});

test('invalid date, stage, missing step, company or bad ID return 400', async () => {
  const { cookie } = await register('bad@example.test');
  for (const invalid of [{ company: '  ' }, { stage: 'pending' }, { due_date: '2027-01-01' },
    { due_date: '2027-02-29', next_step: 'Call' }, { location: 1 }]) {
    await request('POST', '/applications', 400, cookie, { ...sample, ...invalid });
  }
  await request('GET', '/applications/hello', 400, cookie);
});

test('unknown routes and broken JSON use JSON errors', async () => {
  await request('GET', '/unknown', 404);
  const res = await fetch(base + '/auth/login', { method: 'POST',
    headers: { 'Content-Type': 'application/json' }, body: '{' });
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error, 'Invalid JSON.');
});
