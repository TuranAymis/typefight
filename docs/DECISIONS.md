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

> TODO (Turan): add the decision date for rows marked "–" if you know it.
