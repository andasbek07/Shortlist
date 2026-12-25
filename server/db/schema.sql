CREATE TABLE IF NOT EXISTS users (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 60),
  email TEXT NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS applications (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company TEXT NOT NULL CHECK (char_length(btrim(company)) BETWEEN 1 AND 80),
  role TEXT NOT NULL CHECK (char_length(btrim(role)) BETWEEN 1 AND 100),
  location TEXT NOT NULL CHECK (char_length(btrim(location)) BETWEEN 1 AND 80),
  stage TEXT NOT NULL CHECK (stage IN ('Saved','Applied','Interview','Offer','Closed')),
  next_step TEXT NOT NULL DEFAULT '' CHECK (char_length(next_step) <= 100),
  due_date DATE,
  notes TEXT NOT NULL DEFAULT '' CHECK (char_length(notes) <= 1500),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (due_date IS NULL OR (next_step <> '' AND stage <> 'Closed'))
);

-- A second user can track the same role. Within one account, case is irrelevant.
CREATE UNIQUE INDEX IF NOT EXISTS unique_application
ON applications (user_id, lower(company), lower(role));
