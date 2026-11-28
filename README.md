# Saadiya Arts and Science College Cricket Prediction Game

A deployable, mobile-responsive cricket prediction application with a static participant/admin frontend, an Express REST API, and a PostgreSQL database. The frontend and backend are independent deployables; student records are only returned from authenticated administrator endpoints.

## Project layout

```text
frontend/   Static HTML, CSS, vanilla JavaScript, and Vercel build files
backend/    Express API, PostgreSQL schema/initializer, and API tests
```

## Requirements

- Node.js 20 or newer and npm.
- PostgreSQL 14 or newer, or a Supabase PostgreSQL project.
- A modern browser.

## Run locally

### 1. Configure and initialize PostgreSQL

Create a database (or use a Supabase project), then open a PowerShell terminal in `backend`:

```powershell
Copy-Item .env.example .env
```

Edit `backend/.env` with:

- `DATABASE_URL`: PostgreSQL connection URL.
- `DATABASE_SSL`: `false` for a local PostgreSQL instance; `true` for Supabase/hosted PostgreSQL.
- `FRONTEND_ORIGINS`: local frontend origin, initially `http://localhost:4173`.
- `JWT_SECRET`: at least 32 random bytes; keep it private.
- `ADMIN_EMAIL` and `ADMIN_PASSWORD`: the initial administrator login. The password must be 12–72 UTF-8 bytes.

Then run:

```powershell
npm install
npm run db:init
npm start
```

The API listens on `http://localhost:3000` unless `PORT` is set. Initialization creates the schema, seeds the four initial teams only if they do not already exist, and creates/updates the bootstrap administrator with a bcrypt password hash. Re-running `npm run db:init` resets that administrator's password to the current `ADMIN_PASSWORD`; it does not overwrite edited team names.

### 2. Build and run the frontend

In a second PowerShell terminal, open `frontend` and run:

```powershell
$env:API_BASE_URL = "http://localhost:3000"
npm run build
npm run serve
```

Open `http://localhost:4173` for the participant page. The separate administrator URL is `http://localhost:4173/admin/`; there is deliberately no admin link on the public page.

The frontend build reads `API_BASE_URL` and writes it into the generated `dist/config.js`. Do not put database credentials, admin credentials, or signing secrets in frontend configuration.

### 3. Run backend checks

In `backend`:

```powershell
npm test
```

The health endpoint is `GET /api/health`; it returns HTTP 200 when PostgreSQL is reachable and HTTP 503 when it is not.

## API overview

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API/database health |
| `GET` | `/api/teams` | Public | Current team IDs and names only |
| `POST` | `/api/submissions` | Public | Submit `{ "name", "className", "teamId" }` |
| `POST` | `/api/auth/login` | Public, rate-limited | Administrator sign-in |
| `GET` | `/api/auth/me` | Admin bearer token | Validate the current admin session |
| `POST` | `/api/auth/logout` | Admin bearer token | Revoke the current administrator session |
| `GET` | `/api/admin/dashboard` | Admin bearer token | Counts, paginated supporter records, optional `teamId`, `search`, `page`, and `limit` |
| `PATCH` | `/api/admin/teams/:id` | Admin bearer token | Rename a team using `{ "name": "..." }` |

Admin requests use `Authorization: Bearer <token>`. Access tokens expire after eight hours and are kept in browser `sessionStorage` (not a cookie), so browsers do not attach them automatically to cross-site requests. Logout revokes the database-backed session and clears the browser token. Student names/classes and supporter statistics are never included in public API responses.

## Manual deployment

Deploy these services yourself; this project does not deploy or connect accounts.

### Supabase (PostgreSQL)

1. Create a Supabase project and copy its PostgreSQL connection string from **Project Settings → Database → Connection string**. Use a connection option supported by your Render region/network (the Supabase pooler is an option if a direct connection is unavailable).
2. Keep the password in the connection URL correctly URL-encoded if it contains reserved URL characters.
3. Use this URL as the Render `DATABASE_URL`; set `DATABASE_SSL=true` and `DATABASE_SSL_REJECT_UNAUTHORIZED=true`.
4. Run `npm run db:init` once against this database from the backend directory, with `ADMIN_EMAIL` and `ADMIN_PASSWORD` set. Use the Render shell or a trusted local machine with the production environment variables. Do not commit the production `.env`.
5. Supabase backups and database access policies are managed in your Supabase project. This API connects with the PostgreSQL role in `DATABASE_URL`; use a dedicated least-privilege role if your operational setup supports it.

### Render (backend)

1. Create a new **Web Service** from this repository and set its root directory to `backend`.
2. Set the build command to `npm install` and the start command to `npm start`.
3. Configure the environment variables:
   - `NODE_ENV=production`
   - `DATABASE_URL` from Supabase.
   - `DATABASE_SSL=true` and `DATABASE_SSL_REJECT_UNAUTHORIZED=true`.
   - `JWT_SECRET` as a securely generated random value of at least 32 bytes.
   - `FRONTEND_ORIGINS=https://your-project.vercel.app` (comma-separated if you also use a custom frontend domain).
   - `ADMIN_EMAIL` and `ADMIN_PASSWORD` for the bootstrap administrator. Use a unique password; `npm run db:init` applies it as a bcrypt hash.
   - `TRUST_PROXY=true` when running behind Render's proxy, so client IP-based login rate limiting uses the forwarded client address.
4. Run the database initializer once against the production database before opening the app. It can be run in the Render shell with the same environment variables or from a trusted machine.
5. Use `https://<your-render-service>.onrender.com/api/health` as the deployment health-check path.

Render supplies `PORT`; the server binds to it. Do not set `FRONTEND_ORIGINS` to `*`.

### Vercel (frontend)

1. Import the repository as a Vercel project and set the project root directory to `frontend`.
2. Use `npm run build` as the build command and `dist` as the output directory.
3. Add the build environment variable `API_BASE_URL=https://<your-render-service>.onrender.com`. Vercel builds fail if this is missing or is not HTTPS.
4. Add the final Vercel URL (and any custom domain) to Render's `FRONTEND_ORIGINS`, redeploy the backend if needed, and confirm the health endpoint.
5. Visit `/` for the participant game and `/admin/` for the separate administrator login.

The frontend API URL is injected at build time; rebuilding after changing the Render URL is required. The backend CORS allowlist must contain the exact deployed frontend origins, including `https://` and excluding URL paths.

## Security and operations

- Never expose `DATABASE_URL`, `JWT_SECRET`, or bootstrap admin credentials in frontend files or source control.
- Rotate the JWT secret to invalidate all active tokens; redeploy the backend afterward.
- The database stores a stable team ID on every submission, so team renames do not alter historical associations.
- Admin dashboard entries are paginated (50 per page by default); searches and team filters stay on the protected API.
- Participant submission rate limits are broad enough for shared campus networks; admin login has a stricter per-IP limit.
- Use HTTPS for deployed frontend and backend. Keep PostgreSQL reachable only from trusted services, and arrange routine database backups and student-record retention with the college.

