// Read the same database as the running API. Only print non-sensitive columns.
import pg from 'pg';
import { connectionOptions } from '../server/db/database.js';

const db = new pg.Client(connectionOptions());
await db.connect();
try {
  const email = (process.argv[2] || 'demo@shortlist.test').toLowerCase();
  const { rows } = await db.query(`
    SELECT a.id, a.user_id, u.name, a.company, a.role, a.stage, a.due_date
    FROM applications a JOIN users u ON u.id = a.user_id
    WHERE u.email = $1 ORDER BY a.updated_at DESC, a.id DESC LIMIT 12`, [email]);
  console.table(rows);
} finally {
  await db.end();
}
