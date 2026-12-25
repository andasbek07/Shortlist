import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
import pg from 'pg';

if (existsSync('.env')) process.loadEnvFile('.env');
// Keep a PostgreSQL DATE as YYYY-MM-DD, without a time zone conversion.
pg.types.setTypeParser(1082, value => value);

export const local = !process.env.DATABASE_URL;
const folder = resolve('.local');
const passwordFile = resolve(folder, 'db-password');

export function connectionOptions() {
  if (!local) return { connectionString: process.env.DATABASE_URL };
  return {
    host: '127.0.0.1', port: Number(process.env.PG_LOCAL_PORT || 55432),
    user: 'postgres', database: 'postgres', password: readFileSync(passwordFile, 'utf8')
  };
}

// Starts a normal PostgreSQL process with its own data directory and port.
async function startLocalServer() {
  const { default: EmbeddedPostgres } = await import('embedded-postgres');
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  if (!existsSync(passwordFile)) {
    writeFileSync(passwordFile, randomBytes(32).toString('hex'), { mode: 0o600 });
  }
  const databaseDir = resolve(folder, 'pgdata');
  const { user, password, port } = connectionOptions();
  const cluster = new EmbeddedPostgres({
    databaseDir, user, password, port, persistent: true, authMethod: 'scram-sha-256',
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
    postgresFlags: ['-h', '127.0.0.1', '-c', 'unix_socket_directories=', '-c', 'timezone=Asia/Almaty'],
    onLog: line => { if (/FATAL|PANIC/.test(line)) console.error(line); }
  });
  if (!existsSync(resolve(databaseDir, 'PG_VERSION'))) await cluster.initialise();
  await cluster.start();
  return cluster;
}

export async function openDatabase() {
  const cluster = local ? await startLocalServer() : null;
  const db = new pg.Pool(connectionOptions());
  db.on('error', err => console.error('Idle database connection:', err.message));
  await db.query(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  if (local) await db.query(readFileSync(new URL('./seed.sql', import.meta.url), 'utf8'));
  return { db, cluster };
}
