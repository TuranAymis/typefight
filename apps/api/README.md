# @typefight/api

Hono API. It runs in two places with the same routes and SQL:

| Where                       | Entry                              | Database                | Migrations             |
| --------------------------- | ---------------------------------- | ----------------------- | ---------------------- |
| Local development and tests | `scripts/dev.mjs` (Node)           | PostgreSQL 16 in Docker | `migrations-postgres/` |
| Staging and production      | `src/index.ts` (Cloudflare Worker) | Cloudflare D1           | `migrations/`          |

Run locally with `npm run setup:local` and `npm run dev:api` from the repository root (see `docs/LOCAL_DEV.md`). Routes use the small `Database` interface in `src/db.ts`; D1 satisfies it as is and `src/node/postgres.ts` implements it for PostgreSQL. Keep queries in the SQL both databases accept, and add a schema change to both migration directories: `npm test` runs on PostgreSQL, `npm run test:d1` runs the same suite on a SQLite stand-in for D1.

`src/node/pgConnection.ts` is a small PostgreSQL client without dependencies (new packages need approval). It has no TLS, and `src/node/config.ts` accepts only addresses on this machine. Replace it with the `pg` driver before connecting to a database elsewhere.

The `GET /health` endpoint returns `{ "status": "ok" }`.

In the deployed environments the `DB` binding connects the Worker to the `typefight-db` D1 database. `GET /health/db` checks the connection with `SELECT 1 AS ok` and returns `{ "status": "ok", "db": true }` when it succeeds.

`GET /api/profile/:id` includes `cursorEffect` (default: `default`). `PUT /api/player/cursor-effect` accepts `{ "effectId": "pulse" }` with the player's device token as a Bearer token. It returns `{ "effectId": "pulse" }`, rejects unknown effects with 400 and locked effects with 403, and limits each authenticated player to 20 attempts per ten minutes (429 with `Retry-After`). Migration `0006_cursor_effect.sql` adds the saved selection and write-budget table; apply it before deploying this endpoint.

## Analytics

`POST /api/events` takes `{ "clientId": "<32 hex>", "events": [{ "name": "game_open" }, { "name": "sim_started", "props": { "lang": "en" } }] }` (at most 20 events, 4 KB). The events and their properties are fixed in `packages/texts/src/analyticsEvents.ts`: `game_open`, `sim_started`, `sim_completed`, `duel_started`, `duel_completed`, `rematch`, `glitch_fired`. Properties are enums only, the whole batch is rejected with 400 if one event is outside the schema, and a device may write 600 events an hour (429). The server stamps every event with its own UTC clock. No IP address, nickname or typed text is stored; `clientId` is a random id made in the browser and not linked to a player. Migration `0007_analytics.sql` adds the table; apply it before deploying.

`GET /api/admin/metrics?days=30` (1-90) returns event counts, active clients, D1 and D7 retention, duels per player and rematch rate. It needs `Authorization: Bearer <METRICS_TOKEN>` and does not exist (404) until the secret is set: `npx wrangler secret put METRICS_TOKEN`. D1 retention is the share of visitors who open the game again exactly one day after their first visit (D7: seven days), counted only over visitors old enough to have had the chance. Duels per player is `duel_completed` events divided by the devices that completed one; rematch rate is `rematch` divided by `duel_completed`.

The web app sends events only when the player has not enabled Do Not Track or Global Privacy Control. To also load Cloudflare Web Analytics, build the web app with `VITE_CF_BEACON_TOKEN=<32-char site token>`; without it no third-party script is loaded.

`npm run dev:worker` runs the Worker itself against a local D1 simulator (`npm run db:migrate:worker` first). To check the remote database manually, run `npx wrangler d1 execute typefight-db --remote --command "SELECT 1"`.
