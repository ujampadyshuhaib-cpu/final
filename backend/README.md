# Backend

Express API and PostgreSQL schema for the Saadiya cricket prediction game. See the repository [README](../README.md) for full local setup, API, Supabase, Render, and Vercel instructions.

## Database initialization

1. Copy `.env.example` to `.env` and set `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
2. Set `DATABASE_SSL=true` for a hosted PostgreSQL service such as Supabase. SSL certificate verification stays enabled unless explicitly configured otherwise.
3. Run `npm install`, then `npm run db:init`.

The initializer applies `database/schema.sql`, creates the four stable team IDs if missing, and upserts the bootstrap admin with a bcrypt hash. Re-running it updates the bootstrap admin password to the configured value, revokes existing admin sessions, and preserves team names already edited in the dashboard.

## API

Run `npm start`. The API listens on `PORT` (default `3000`) and requires `DATABASE_URL`, a `JWT_SECRET` of at least 32 bytes, and at least one comma-separated `FRONTEND_ORIGINS` entry. `GET /api/health` reports database availability. Run `npm test` for focused input/helper tests.

