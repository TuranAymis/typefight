# AGENTS.md — Developer & AI Agent Guidelines for TypeFight.io

## 1. Authoritative Specification

> [!IMPORTANT]
> [docs/spec.md](docs/spec.md) is the **authoritative design document** for this project.
> It is written in Turkish. **It MUST be read at the start of every session.**
>
> All code, identifiers, comments, file names, commit messages, and project documentation that you write **must be in English**.

---

## 2. Technology Stack (FIXED — Do Not Substitute)

The following stack is strictly fixed. Do not replace, upgrade, or add alternative frameworks:

- **Repo layout:** npm-workspaces monorepo (`apps/web`, `apps/api`, `packages/engine`, `packages/texts`).
- **Frontend & Bundler:** Vite + React + TypeScript (strict mode enabled), in `apps/web`.
- **State Management:** Zustand.
- **Styling:** Plain CSS Modules only.
- **Backend:** Hono in `apps/api`. Local development and tests: Node server + PostgreSQL 16 in Docker. Deployed environments until go-live on Turan's server: Cloudflare Worker + Cloudflare D1; web deploys to Cloudflare Pages.
- **Testing:** Vitest (unit) + Playwright (E2E). Lint/format: ESLint + Prettier.
  - **No Phaser, no 2D/3D game engine libraries.**
  - **No UI component libraries (no MUI, Shadcn, Chakra, etc.), no Tailwind CSS.**
  - **No localStorage/sessionStorage.** Client persistence will use IndexedDB in a later phase.

> The stack in this section wins where `docs/spec.md` disagrees on backend/monorepo. Task tracking lives in GitHub Issues and the "Otonom Yazılım Merkezi" GitHub Project; the old Trello cards are archived and no longer used.

---

## 3. Directory Structure & Boundaries

```
apps/web/src/
  ui/        React components, screens, layout, and CSS modules.
  store/     Zustand stores bridging UI and engine.
apps/api/    Hono API. src/index.ts is the Worker entry (D1), src/node/ the Node servers (local and production)
             and PostgreSQL access.
             migrations/ is for the deployed D1, migrations-postgres/ for PostgreSQL.
packages/
  engine/    Pure game logic. MUST NOT import react, react-dom, or touch document/window.
             Plain functions, state reducers/models, and types only.
  texts/     JSON content (word lists, tiers, narrative passages) and their type definitions.
```

### The `engine/` Purity Rule & Why It Exists

**Rule:** Nothing under `packages/engine/` may import `react`, `react-dom`, or reference global browser objects (`window`, `document`, `localStorage`, `sessionStorage`, etc.).
This boundary is enforced at build and lint time via strict ESLint rules (`no-restricted-imports`, `no-restricted-globals`).

**Why this boundary exists:**

1. **Deterministic Simulation & Replays:** The typing rules (blocking input, sequential indices, word drops) must run headlessly and deterministically.
2. **Future Networking:** In future PvP phases (Phase 3), the same core logic models will run client/server headlessly to validate tick streams and inputs without browser overhead.
3. **Decoupled Architecture & Testing:** Game state transitions can be fully unit-tested with fast, zero-DOM runner tests.
4. **Performance:** Prevents React re-render cycles or UI reflows from leaking into high-frequency typing calculations.

---

### Determinism Rule (extension of the purity rule)

`packages/engine/` MUST NOT read the clock or generate randomness itself.

- **FORBIDDEN inside engine/:** `Date.now()`, `new Date()`,
  `performance.now()`, `Math.random()`, and any other ambient source
  of time or entropy.
- **Instead:** timestamps are passed in as parameters. Randomness comes
  from an injected seeded RNG. The caller owns the clock and the seed.

Add `performance` to `no-restricted-globals` and add lint rules banning
`Date.now`, `new Date`, and `Math.random` under `packages/engine/**`.

**Why:** The engine's value is that the same inputs always produce the
same outputs. Deterministic replay tests, difficulty simulation, and
Phase 3 server-side validation all depend on this. A single `Date.now()`
call breaks all three, passes lint, passes tests, and will not be
noticed for months.

## 4. Naming Conventions

- **React Components & Screens:** `PascalCase` (e.g., `MenuScreen.tsx`, `SimulatorScreen.tsx`, `HeaderBar.tsx`).
- **Types & Interfaces:** `PascalCase` (e.g., `Screen`, `AppState`, `TierConfig`).
- **Zustand Hooks & Functions:** `camelCase` starting with `use` for hooks (e.g., `useAppStore.ts`), `camelCase` for actions and utilities.
- **Modules & File Names:** `camelCase` for utility/store files (e.g., `useAppStore.ts`), `PascalCase` for React component files (`MenuScreen.tsx`).
- **Constants:** `UPPER_SNAKE_CASE` (e.g., `MAX_ACTIVE_WORDS`, `DEFAULT_FALL_SPEED`).
- **CSS Modules:** `[ComponentName].module.css`. Class names use `kebab-case` (e.g., `.cyber-button`, `.screen-container`).

---

## 5. Explicit "DO NOT DO" List

- **DO NOT** add another backend framework or database; the backend is Hono with PostgreSQL (Docker, local and tests) and, until go-live, Worker + D1 (deployed).
- **DO NOT** write API SQL that only one of the two databases accepts, and add every schema change to both `apps/api/migrations/` and `apps/api/migrations-postgres/`. `npm test` runs on PostgreSQL, `npm run test:d1 -w @typefight/api` on the D1 stand-in.
- **DO NOT** install or use Phaser or any game engine library.
- **DO NOT** use UI libraries (MUI, Radix, Lucide, Tailwind, etc.). Use plain CSS modules.
- **DO NOT** use `localStorage` or `sessionStorage`. Client persistence will be IndexedDB later.
- **DO NOT** use TypeScript `any`. The codebase enforces strict type safety (`strict: true`, `noUncheckedIndexedAccess: true`, `@typescript-eslint/no-explicit-any: "error"`).
- **DO NOT** place game logic, typing engines, or word spawning outside `packages/engine/`.
- **DO NOT** import React or access DOM/browser globals (`window`, `document`) inside `packages/engine/`.

## 6. Testing

- **Vitest.** No DOM environment for engine tests.
- Every pure function in `packages/engine/` ships with unit tests in the
  same task. Untested engine code is not done.
- Tests call engine functions directly. No React Testing Library
  for engine logic.

## 7. Content Is Data

Tier parameters, word pools, enemy definitions, and narrative text live
in `packages/texts/` as JSON with TypeScript types. Adding content must
never require changing code. Do not hardcode tier values, spawn
intervals, fall speeds, or word lists in TypeScript files.

## 8. Character Set (from spec 2.1)

All typed text is lowercase `a-z` and space only. No uppercase, no
punctuation, no digits, no other scripts. This applies to word pools,
boss passages, and every test fixture. Narrative text that is READ but
never TYPED is exempt and uses normal orthography.

### 8.1 Key Repeat Rule

Key repeat events (`event.repeat === true`) are discarded at the input
bridge and never reach the reducer. Rationale: holding a key would
auto-advance repeated letters, would turn one held mistake into many
counted errors, and would inject machine-perfect intervals into the
keystroke timing data used for anti-cheat.

## 9. Dependencies

Do not add any npm package without asking first. State what it does,
why the standard library or existing stack cannot cover it, and its
bundle cost.

## 10. Commands

- Install: `npm ci` (Node 22, npm workspaces)
- Dev server: `npm run dev`
- Fully local (no cloud; needs Docker): `npm run setup:local` (starts PostgreSQL, applies the migrations), then `npm run dev:api` + `npm run dev`; reset with `npm run db:reset:local`. See `docs/LOCAL_DEV.md`
- Quality: `npm run format:check`, `npm run lint`, `npm run typecheck` (all three: `npm run check`)
- Unit and E2E tests need the database container: `docker compose up -d --wait`
- Unit tests: `npm test`; API suite on the D1 stand-in: `npm run test:d1 -w @typefight/api`; engine coverage: `npm run test:engine`
- E2E (Playwright, page objects, smoke/regression): `npm run test:e2e` (first run: `npx playwright install chromium`)
- Build: `npm run build`; CrazyGames portal build: `npm run build:crazygames`; script tests: `npm run test:scripts`
- Smoke test against a deployed API/web: `npm run smoke` (see `docs/monitoring.md`)

## 11. CI and Deployment

- `.github/workflows/ci.yml` runs on every pull request and push to `main`: format check, lint, typecheck, unit tests (PostgreSQL in Docker, then the D1 stand-in), engine coverage, E2E, builds and portal build checks.
- The production server (Docker, own server) is updated by hand with `scripts/deploy.sh`; no workflow deploys it. Steps, settings and the image: `docs/DEPLOY.md`.
- `.github/workflows/deploy-staging.yml` runs on every push to `main`: applies staging D1 migrations, deploys the staging API Worker and the web app to Cloudflare Pages (staging), then runs the smoke test. A merge to `main` therefore deploys staging and migrates the staging database.

## 12. Project Tracking and Documentation

- Tasks: GitHub Issues in this repository, titled `[TFIGHT] [No] - Task`, tracked on the "Otonom Yazılım Merkezi" GitHub Project (#2). Trello and Notion are not used (old records are archived in `docs/PRODUCT_ANALYSIS.md`).
- Live status: the `## Canlı Proje Özeti` block at the top of `README.md`; update it when a task is done or moves to `Karar Bekliyor` (decision needed).
- Product analysis: `docs/PRODUCT_ANALYSIS.md`. Technical specs: `docs/specs/` (the authoritative game design stays in `docs/spec.md`). Technical decisions: `docs/DECISIONS.md`.
- This repository is public: never put local paths, personal e-mail addresses or legal discussion in issues, PRs or files.
