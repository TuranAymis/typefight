## Canlı Proje Özeti

> Son güncelleme: 2026-12-22. Kaynak: repo git geçmişi, issue'lar, PR'lar ve Actions koşuları.

### Durum

Testte. Simülatör, hayalet düellosu, Elo, liderlik, rozetler ve kozmetik efektler çalışıyor. Staging ve production API hazır: D1 migration'ları 0001–0007 iki ortamda uygulandı, production API smoke 10/10 geçti (3 Aralık). Web production alan adı henüz uygulamaya bağlı değil. `main` (`2c6f2bd`) için CI ve staging deploy başarılı (3 Aralık). Lokal geliştirme ve testler Docker'daki PostgreSQL'de çalışıyor; staging ve production hâlâ Cloudflare D1'de. Kendi sunucuda Docker ile yayın için imaj ve kurulum adımları hazır, kurulum yapılmadı ([`docs/DEPLOY.md`](docs/DEPLOY.md)).

### Son Tamamlananlar

- Sunucu sürümü: API ve web tek container'da, PostgreSQL 16 ile; kurulum provası HTTPS üzerinden 12/12 smoke geçti (22 Aralık)
- Lokal ve test veritabanı D1'den Docker PostgreSQL'e taşındı; bazı nakavtla biten düelloların sonucunun reddedilmesi düzeltildi (`[TFIGHT] [09]`, 16 Aralık, PR #17)
- 05.11 tasarımı `main`'e alındı; 360/768/1024/1280 genişliklerde lokal görsel kontrol yapıldı, bulgular düzeltildi (`[TFIGHT] [05]`, PR #16, 16 Aralık)
- Production D1 migration, secret'lar ve yayın öncesi API kontrolü (`[TFIGHT] [07]`, `[TFIGHT] [08]`, 3 Aralık)
- Staging D1 migration'ları ve staging smoke testi yeşil (`[TFIGHT] [06]`, 3 Aralık)
- Gauntlet modu v1.0 kapsamından çıkarıldı (`[TFIGHT] [04]`, 2 Aralık)
- Oyun sayfası POM'u; E2E smoke ve regression olarak ayrıldı (`[TFIGHT] [01]`, PR #11, 3 Aralık)
- Menü, simülatör ve sonuç ekranı E2E; bloklayan modelde skor hatası düzeltildi (`[TFIGHT] [02]`, PR #10, 2 Aralık)

### Senden Beklenenler

- Canlı adresin seçilmesi (öneri: `typefight.kurala.fun`), DNS kaydı ve sunucuya kurulum onayı ([`docs/DEPLOY.md`](docs/DEPLOY.md))
- Gizlilik metninin okunup onaylanması (`docs/privacy-policy-draft.md`)
- Glitch efektlerinin arayüze bağlanıp bağlanmayacağı (kurucu kararı)
- Alpha ve kapalı beta için gerçek oyuncular

Ayrıntılı iş analizi: [`docs/PRODUCT_ANALYSIS.md`](docs/PRODUCT_ANALYSIS.md) · Kararlar: [`docs/DECISIONS.md`](docs/DECISIONS.md) · Şartnameler: [`docs/specs/`](docs/specs/)

---

# TypeFight.io ⚔️

Production operations: [Monitoring and post-deploy smoke test runbook](docs/monitoring.md).

TypeFight.io is a competitive, browser-based typing game that treats keyboard input as a weapon and movement mechanism. Designed with a sleek cyberpunk aesthetic, high-contrast typography, and strict competitive integrity.

> **Authoritative Specification:** [docs/spec.md](docs/spec.md) (in Turkish)  
> **Agent & Architecture Guidelines:** [AGENTS.md](AGENTS.md)
> Summary only. `docs/spec.md` is authoritative; if the two disagree,
> the spec wins.

---

## 🎮 Game Modes (MVP Scope)

- **The Simulator (Training Ground):** Endless single-line word stream with blocking input model. Tracks WPM, accuracy, and keystroke latency distribution.
- **The Gauntlet (RPG Campaign):** Wave defense combat against descending words with target-locking mechanics, idle misfire penalties, and boss encounters.

---

## ⚡ Core Typing Mechanics (Spec Section 2)

- **Input Model:** **Blocking**. The cursor only advances when the correct character is pressed.
- **Character Set:** Lowercase `a`–`z` and space (` `) only. Modifiers, numbers, uppercase, and punctuation are ignored as non-events and do not penalize accuracy.
- **Error Handling:** Wrong keys are ignored without advancing the cursor. They count toward `totalKeypresses` and flag the current index as an error.
- **No Backspace:** Because the cursor never moves past an uncorrected error, backspace is disabled and unnecessary.
- **Scoring Formulas:**
  - `WPM = (correct_characters / 5) / (elapsed_time_minutes)`
  - `Accuracy = first_attempt_hits / total_keypresses`
  - `Score = WPM × Accuracy`

---

## 🏗️ Architecture & Boundaries

TypeFight is an npm-workspaces monorepo. Responsibilities are strictly separated:

```
apps/
  web/            React + Vite + TypeScript client (ui/, store/ with Zustand, CSS Modules).
  api/            Hono API: Node + PostgreSQL locally, Cloudflare Worker + D1 when deployed.
                  Server-side score validation.
packages/
  engine/         Pure, deterministic game logic. Zero React or DOM dependencies.
                  No window, document, localStorage, performance, or ambient time (Date.now, Math.random).
  texts/          Word pools, tier configs and content types (data only, no logic).
```

### The Engine Purity & Determinism Rule

All logic under `packages/engine/` is completely deterministic:

- Timestamps and entropy must be injected as parameters.
- Build and lint rules (`eslint.config.js`) actively fail if `packages/engine/` imports React packages or references `window`, `document`, `localStorage`, `performance`, `Date.now()`, `new Date()`, or `Math.random()`.
- Ensures zero-DOM headless execution, deterministic replays, and future multiplayer server-side tick validation.

---

## 🛠️ Technology Stack

- **Backend:** [Cloudflare Workers](https://workers.cloudflare.com/) + [Hono](https://hono.dev/) + Cloudflare D1 when deployed; Node + [PostgreSQL](https://www.postgresql.org/) 16 in Docker locally
- **Frontend & Bundler:** [Vite](https://vitejs.dev/) + [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) (Strict Mode)
- **State Management:** [Zustand](https://zustand-demo.pmnd.rs/)
- **Styling:** Plain CSS Modules (No Tailwind, no external UI frameworks)
- **Testing:** [Vitest](https://vitest.dev/) (Node environment, zero-DOM for engine tests)
- **Linting & Formatting:** ESLint 9 (strict typing, `any` banned, engine purity boundaries) and Prettier
- **Persistence:** PostgreSQL (local server), D1 (deployed server) and IndexedDB (client, planned)

---

## 🚀 Getting Started

### Prerequisites

- Node.js (v20+ recommended)
- npm (v10+)
- Docker (local database and tests)

### Installation

```bash
npm install
```

### Development Server

```bash
npm run setup:local   # starts PostgreSQL in Docker and applies the migrations
npm run dev:api       # API on port 8787
npm run dev           # web, in a second terminal
```

Open [http://localhost:5173](http://localhost:5173) in your browser. Details: [docs/LOCAL_DEV.md](docs/LOCAL_DEV.md).

### Scripts

| Command                | Description                                               |
| ---------------------- | --------------------------------------------------------- |
| `npm run dev`          | Starts the web dev server (`apps/web`)                    |
| `npm run build`        | Typechecks and builds production static bundle to `dist/` |
| `npm test`             | Runs all unit tests with Vitest (needs the database)      |
| `npm run test:watch`   | Runs Vitest in watch mode                                 |
| `npm run typecheck`    | Validates strict TypeScript compilation (`tsc --noEmit`)  |
| `npm run lint`         | Runs ESLint with engine boundary & strict rules           |
| `npm run format`       | Formats the repository with Prettier                      |
| `npm run format:check` | Checks repository formatting with Prettier                |
| `npm run check`        | Runs format check, lint, and typecheck in sequence        |

---

## 📜 Development Guidelines

- All written code, identifiers, comments, commit messages, and documentation **must be in English**.
- Always consult [AGENTS.md](AGENTS.md) and [docs/spec.md](docs/spec.md) before implementing features.
