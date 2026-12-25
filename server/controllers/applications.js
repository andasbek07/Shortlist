import { fail } from '../middleware/errors.js';

const stages = ['Saved', 'Applied', 'Interview', 'Offer', 'Closed'];

function fields(body) {
  function text(key, limit, required = true) {
    const value = body?.[key] ?? '';
    if (typeof value !== 'string' || (required && !value.trim()) || value.trim().length > limit || value.includes('\0')) {
      fail(400, 'Invalid ' + key + ' (max ' + limit + ' characters).');
    }
    return value.trim();
  }

  const company = text('company', 80);
  const role = text('role', 100);
  const location = text('location', 80);
  const stage = text('stage', 20);
  const step = text('next_step', 100, false);
  const notes = text('notes', 1500, false);
  const date = body.due_date ?? null;
  if (!stages.includes(stage)) fail(400, 'Unknown application stage.');
  if (date !== null) {
    if (typeof date !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) {
      fail(400, 'Enter a real date in YYYY-MM-DD format.');
    }
    if (!step || stage === 'Closed') fail(400, 'A due date requires an active next step.');
  }
  return [company, role, location, stage, step, date, notes];
}

// A valid login alone does not grant access to another student's record.
export async function checkOwner(req, res, next) {
  const id = req.params.id;
  if (!/^[1-9]\d{0,9}$/.test(id) || Number(id) > 2147483647) fail(400, 'Invalid ID.');
  const result = await req.app.locals.db.query('SELECT * FROM applications WHERE id = $1', [id]);
  if (!result.rowCount) fail(404, 'Application not found.');
  req.record = result.rows[0];
  if (req.record.user_id !== req.user.id) fail(403, 'This application belongs to another user.');
  next();
}

export async function list(req, res) {
  const result = await req.app.locals.db.query(
    'SELECT * FROM applications WHERE user_id = $1 ORDER BY updated_at DESC, id DESC', [req.user.id]);
  res.json(result.rows);
}

export async function create(req, res) {
  const result = await req.app.locals.db.query(`
    INSERT INTO applications(company,role,location,stage,next_step,due_date,notes,user_id)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`, [...fields(req.body), req.user.id]);
  res.status(201).json(result.rows[0]);
}

export async function update(req, res) {
  const result = await req.app.locals.db.query(`
    UPDATE applications SET company=$1, role=$2, location=$3, stage=$4,
      next_step=$5, due_date=$6, notes=$7, updated_at=now()
    WHERE id=$8 AND user_id=$9 RETURNING *`, [...fields(req.body), req.record.id, req.user.id]);
  if (!result.rowCount) fail(404, 'Application not found.');
  res.json(result.rows[0]);
}

export async function remove(req, res) {
  const result = await req.app.locals.db.query(
    'DELETE FROM applications WHERE id=$1 AND user_id=$2', [req.record.id, req.user.id]);
  if (!result.rowCount) fail(404, 'Application not found.');
  res.status(204).end();
}
