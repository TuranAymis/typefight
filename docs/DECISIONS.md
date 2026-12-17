# Decisions

Technical decisions are recorded here in three parts: decision, reason, alternative. This file was opened on 2026-12-12; the first rows were collected from decisions already written in the repository (source in every row). Add a date to every new decision.

| Date | Decision | Reason | Alternative | Source |
| --- | --- | --- | --- | --- |
| – | npm-workspaces monorepo: `apps/web`, `apps/api`, `packages/engine`, `packages/texts` | Shared pure engine for client and server | Single app (as in `docs/spec.md`) | `AGENTS.md` §2 |
| – | Web: Vite + React + TypeScript (strict), Zustand, plain CSS Modules; no UI libraries, no Tailwind, no game engine | Fixed stack | Phaser, UI component libraries | `AGENTS.md` §2, §5 |
| – | Backend: Cloudflare Worker + Hono, Cloudflare D1; web on Cloudflare Pages | – | Other backend framework or database (forbidden) | `AGENTS.md` §2, `apps/api/wrangler.jsonc` |
| – | `packages/engine` is pure and deterministic: no React/DOM, no clock, no randomness (time and seeded RNG are injected) | Deterministic replays, difficulty simulation, server-side validation | – | `AGENTS.md` §3 |
| – | No localStorage/sessionStorage; client persistence will use IndexedDB later | – | – | `AGENTS.md` §2, §5 |
| – | Glitch duels are versioned (`<base-id>:glitch-v1`); markers are rebuilt on the server, client-supplied scores are ignored | Anti-cheat, no schema migration or backfill | – | `docs/adr-glitch-integration.md` |
| 2026-10-16 | Portal: CrazyGames build (`npm run build:crazygames`) | Poki's 16:9 canvas and external-request limits do not fit | Poki | `docs/PRODUCT_ANALYSIS.md`, commit `f68b2c9` |
| – | Phones not supported for now; Q keyboard only (F keyboard ignored) | On-screen keyboard does not open | – | `docs/PRODUCT_ANALYSIS.md` |
| 2026-12-02 | Gauntlet mode removed from v1.0 scope | – | – | issue #5 (`[TFIGHT] [04]`) |
| – | Every new npm package needs approval | Bundle cost and fixed stack | – | `AGENTS.md` §9 |
| 2026-12-14 | (Superseded on 2026-12-16) Development and tests run locally: Worker + D1 in `wrangler dev` local mode (`npm run setup:local`), no Docker; cloud staging/prod D1 is not used in development. The hosting choice for going live is decided with Turan at go-live | Turan's general rule (2026-12-14): every project runs locally, hosting is chosen at go-live; wrangler local mode was preferred over Docker with Turan's approval because it is the same runtime and D1 (SQLite) | Another database in Docker, or wrangler inside a container | `docs/LOCAL_DEV.md`, otonom-merkez `claude/ortak-kurallar.md`, PR #13 |
| 2026-12-15 | The 05.11 redesign is brought to `main` as its visual layer only (tokens, Inter body font, flat background, square corners) plus token-consistency and spacing fixes found in the Playwright visual check; the local-only results/last-run code from the same commit is not ported | The redesign never reached `origin/main`; `main` already shows run results through `useRunStore` (PR #10), so porting the old last-run store would duplicate it | Port the whole local commit, or check the old styles only | issue #6 |
| 2026-12-16 | The local and test database is PostgreSQL 16 in Docker; the deployed Worker stays on D1 until go-live | Turan's decision (2026-12-15): projects on D1 move to PostgreSQL in Docker, deployed Cloudflare resources do not change | Keep D1 in `wrangler dev` | issue #15 |
| 2026-12-16 | One set of routes and queries for both databases behind a narrow `Database` interface (`apps/api/src/db.ts`), limited to the SQL both accept; the API suite runs on PostgreSQL and on the D1 stand-in | The deployed path keeps working and stays tested while it is still on D1 | Two query sets, or an ORM (new package) | issue #15 |
| 2026-12-16 | PostgreSQL migrations live in `apps/api/migrations-postgres/`, applied by a small runner (`src/node/migrate.ts`) | `deploy-staging.yml` applies `apps/api/migrations/` to the remote staging D1, so those files must not change | Rewriting the D1 files in place; a migration package | issue #15 |
| 2026-12-16 | The local PostgreSQL client is written in the repository (`src/node/pgConnection.ts`), without TLS and limited to local addresses | Every new npm package needs approval (`AGENTS.md` §9) | The `pg` driver; recommended before go-live, needs Turan's approval | issue #15 |
| 2026-12-16 | The local API runs in Node through Vite's module loader (`apps/api/scripts/dev.mjs`); `wrangler dev` stays available as `dev:worker` | A Worker in workerd cannot reach PostgreSQL without another package or Hyperdrive; Vite is already installed, and the target server is Docker, not Workers | `wrangler dev` with a PostgreSQL driver, `tsx` (new package) | issue #15 |
| 2026-12-16 | A duel's submitted duration is rounded up instead of to the nearest millisecond | A knockout ends on a keystroke with a fractional time; rounding down put that key after the end and the API rejected the result (422) | Tolerance in the API check | issue #15, `apps/web/src/duel/duelLive.ts` |

> TODO (Turan): add the decision date for rows marked "–" if you know it.
