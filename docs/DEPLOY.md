# Going live on the server

TypeFight's production home is Turan's own server, with Docker (decision of 2026-12-15). The image and the steps below are ready; nothing is installed yet. Until it is, the staging deployment on Cloudflare (`.github/workflows/deploy-staging.yml`) keeps working and does not touch the server. A merge to `main` never updates the server: that is the "Update" step.

## How it runs

One container, `typefight-app` (port 8787), serves the API and the built web app from one Node.js process (`apps/api/src/node/server.ts`).

- **No published port.** The server's Caddy reaches it over the shared `proxy` network and gets the HTTPS certificate itself.
- **Same origin.** The web app calls `/api` on its own address, so no CORS setting is needed.
- **Database:** the `typefight` database and user on the server's shared PostgreSQL 16, over the `db` network. New migrations run when the container starts.
- **Rate limits** count the address that Caddy adds as the last `X-Forwarded-For` value. Addresses sent by the client are dropped (`handler.ts`). With another proxy or a CDN in front of Caddy, this must change first.
- **Memory limit:** 256 MB (about 20 MB used in the rehearsal).

## Settings

They live in `.env` next to the repository checkout on the server (mode 600), never in the repository. Example: `deploy/env.example`.

| Variable | Required | When empty |
| --- | --- | --- |
| `DATABASE_URL` | yes | The container does not start. The host must be a container name: the connection has no TLS |
| `METRICS_TOKEN` | no | `GET /api/admin/metrics` does not exist |
| `ALLOWED_ORIGINS` | no | No other site (for example a game portal) may call the API |
| `VITE_FEEDBACK_URL` | no | No feedback link. It is built into the web app, so a change needs a new deployment |

## First installation

1. Check out the repository on the server with a read-only deploy key, or over HTTPS.
2. Create the database and the user with the server's own script; it writes `DATABASE_URL` to `.env`.
3. In the checkout: `sudo scripts/deploy.sh`.
4. Copy `deploy/typefight.caddy` to Caddy's sites folder, then `caddy validate` and `caddy reload`.
5. DNS: an A record for the chosen address that points to the server ("DNS only" on Cloudflare).
6. From another machine: `npm run smoke -- --api https://<address> --web https://<address>`. It creates one disposable player (`docs/monitoring.md`).

If the address is not `typefight.kurala.fun`, change it in `deploy/typefight.caddy` first.

## Update

```sh
sudo git pull && sudo scripts/deploy.sh
```

`scripts/deploy.sh` builds the image without touching the running container, replaces the container, waits until it is healthy and checks the page, its script, the database and the API from inside. If the new version does not come up, it starts the previous image again and exits with an error. Migrations are not undone.

## After going live

- Remove the Cloudflare side in its own change: the staging workflow, `wrangler.jsonc`, `migrations/` and the D1 stand-in tests. The Cloudflare resources themselves are deleted only with Turan's approval.
- Data: production D1 holds only test players, so the server starts with an empty database.
