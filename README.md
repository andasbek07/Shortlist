# Shortlist

**CSE8603 Web Application Development · Satbayev University**

Students who apply for several internships can lose track of interview dates and tasks across different messages. Shortlist keeps the stage, notes, next action and due date for each application in one place. Each account has its own records.

## Features

- Register, sign in, restore a session after refresh and sign out.
- Create, view, update and delete applications. A confirmation step protects against accidental deletion.
- Search by role, company, city or next step. Filter by stage and sort by company, due date or recent changes.
- Switch between a table and a five-column board. Open any record to update its stage.
- Use Agenda for dated next steps, earliest first. Overdue dates appear in red. Closing a record clears its next step and date.
- See loading, empty, validation and server error states.

## Run locally

Use a normal user account and Node.js 24 with npm. A 64-bit Windows, macOS or Linux laptop with a supported PostgreSQL binary is recommended. The first installation needs internet access. From the project root containing `package.json` run both commands in order.

```sh
npm ci
npm start
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). Keep the terminal open. Stop with Ctrl+C. On Windows, `START-WINDOWS.cmd` runs the installation on first use and starts the app. If PowerShell blocks npm scripts use Command Prompt or `npm.cmd`.

Choose **Explore demo account** or enter `demo@shortlist.test` and `Shortlist26!`. These are public fixtures for a disposable local demo. The shortcut uses the regular login endpoint. The ten sample applications are fictional. Use a separate account for your own data.

### What starts

1. Vite builds the React client into `client/dist`. Express serves the build and API on one origin.
2. Without `DATABASE_URL`, `embedded-postgres` starts a real local PostgreSQL 17 process at `127.0.0.1:55432`. It generates a random database password on first use. The database and password stay under the ignored `.local/` directory. A separate PostgreSQL installation and pgAdmin are optional.
3. The server applies [schema.sql](server/db/schema.sql) and, in local mode, [seed.sql](server/db/seed.sql). The seed inserts sample rows only when it creates the demo user. Edits and deletions persist across restarts.

Run `npm start` again for the defense. Once dependencies are installed, all runtime assets are local. To show database rows during the demo, leave the app running and open a second terminal in this folder.

```sh
npm run db:show
```

This runs a parameterized JOIN on the demo account and prints up to 12 recent rows. For another local account use `npm run db:show -- student@example.test`. The script is a local developer tool with direct database access.

### Optional development mode

After `npm ci`, run `npm run api` in terminal one and `npm run client` in terminal two. Open the Vite URL, normally [http://127.0.0.1:5173](http://127.0.0.1:5173). The proxy forwards `/api` to Express. The browser sends same-origin requests, so the server needs no broad CORS allowance. Use either this setup or `npm start` to avoid port conflicts.

### Optional existing PostgreSQL server

For a separate empty database, example commands for a local PostgreSQL installation with `createdb` and a suitable local administrator are below.

```sh
createdb -h 127.0.0.1 -U postgres shortlist
```

Copy `.env.example` to `.env` in the project root and set `DATABASE_URL` to your own PostgreSQL connection URI for that empty database. The format is `postgresql://USER:PASSWORD@HOST:5432/shortlist`. Then run `npm start`. The API applies the schema, skips the demo seed and hides the demo button. Create an account in the UI. To seed a separate disposable practice database explicitly use `psql -h 127.0.0.1 -U postgres -d shortlist -f server/db/seed.sql` after schema creation. Never seed a publicly accessible database with this account.

| Optional variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Empty | Use an existing database instead of starting the local cluster |
| `PORT` | 3000 | Express port |
| `PG_LOCAL_PORT` | 55432 | Local PostgreSQL port |

No configuration file is required for the default setup. Never commit `.env`, `.local`, database credentials or session cookies. This application binds to the loopback interface for a local defense.

## Architecture and choices

| Layer | Responsibility and rationale |
| --- | --- |
| React 19, Vite 7, CSS | The table, board and agenda reuse one array in React state. Vite runs the development proxy and builds the client. Lucide icons and Manrope ship with the build. |
| Node.js, Express 5 | Routes select handlers, middleware authenticates requests, controllers validate data and run SQL. Errors share one JSON format. |
| PostgreSQL 17, pg | Foreign keys enforce ownership relationships. Parameter placeholders keep values separate from SQL. A unique index prevents duplicates per owner. |
| bcrypt, server sessions | bcrypt hashes passwords at cost 10. The server stores a SHA-256 digest of a random session token. The browser keeps the token in an HttpOnly, SameSite=Strict cookie. A session expires after eight hours. Logout deletes it immediately. |

### Data model

- `users` has an identity primary key, a name, a unique normalized email and a password hash.
- `applications.user_id` references `users.id`. One user can own many applications. A unique index combines owner, lowercase company and lowercase role. A CHECK constraint restricts the stage. A dated task needs a next step and an active stage.
- `sessions.user_id` also references `users.id`. One user can have several sessions. The token digest is the primary key. Deleting a user cascades to both child tables.

### Trace a request

When the user submits a new role, `Editor.commit` calls `Tracker.save`. The `api` helper sends a JSON POST with fetch. The applications router runs `requireSession`. The `create` controller validates the fields, adds the user ID from the session and executes `INSERT ... RETURNING *` with eight parameters. React receives status 201 and places the saved row at the top of its list. On refresh, GET reloads the database rows. Individual reads and changes also pass `checkOwner`.

## REST API

All paths use JSON except 204 responses, which have no body. Protected routes require the `sid` session cookie.

| Method | Path | Auth | Description and success status |
| --- | --- | --- | --- |
| GET | `/api/health` | No | Check the database connection and report demo mode, 200 |
| POST | `/api/auth/register` | No | Create a user and session, 201 |
| POST | `/api/auth/login` | No | Verify credentials and start a session, 200 |
| GET | `/api/auth/me` | Yes | Return the current user without the password hash, 200 |
| POST | `/api/auth/logout` | Yes | Revoke the session and clear the cookie, 204 |
| GET | `/api/applications` | Yes | List the current user's applications, 200 |
| POST | `/api/applications` | Yes | Create a record for the current user, 201 |
| GET | `/api/applications/:id` | Owner | Read a record, 200 |
| PUT | `/api/applications/:id` | Owner | Replace the editable fields, 200 |
| DELETE | `/api/applications/:id` | Owner | Delete a record, 204 |

Example POST or PUT body

```json
{
  "company": "Qadam Lab",
  "role": "Data Analyst Intern",
  "location": "Almaty",
  "stage": "Applied",
  "next_step": "Practice SQL",
  "due_date": "2027-02-01",
  "notes": "Review INNER JOIN and GROUP BY."
}
```

`company`, `role`, `location` and `stage` are required. Stages are Saved, Applied, Interview, Offer and Closed. The optional date uses YYYY-MM-DD or null. PUT replaces omitted optional fields with their defaults. Errors use `{"error":"message"}`.

| Status | Example |
| --- | --- |
| 400 | Invalid JSON, date, stage or missing required data |
| 401 | Incorrect credentials, missing or expired session |
| 403 | Another user owns the record, or the browser marks a request as cross-site |
| 404 | Unknown route or missing record |
| 409 | Duplicate email or duplicate company and role for this user |
| 413 | Request body exceeds 32 KB |
| 500 | Unexpected server error |

## Verification

```sh
npm test
```

Eight integration tests start a temporary PostgreSQL database on port 55433 and an Express server on an available port. They cover seed data, registration, authentication, sign-out, CRUD, validation, duplicate records, JSON errors and access from a second account. The test database is separate from the application's data. [Saved REST Client requests](docs/demo.http) can also be run in order in VS Code with the REST Client extension.

### Live walkthrough

1. Open the demo, filter by Interview and compare the board with Agenda.
2. Open Developer Tools, Network, Fetch/XHR. Add a new role. Check the 201 response and copy its ID.
3. Edit the stage, check the PUT response, reload, then run `npm run db:show`. Compare the database ID and stage with the JSON.
4. Try the same company and role to trigger 409. Delete the new row and show 204. Sign out and reload `/api/applications` to show 401.

## Screenshots

### Application list

![List with stage counts and next steps](docs/images/list.png)

### Board

![Applications grouped by stage](docs/images/board.png)

### Account access

![Sign-in page with the local demo button](docs/images/login.png)

## Scope

Shortlist is a local academic prototype. Students enter applications manually. The agenda displays dates inside the app. Email reminders and automatic job imports are outside this version. Search and sorting run in memory for each user's small list.

AI assistance was used for the implementation, tests and documentation. The repository preserves the development history.
