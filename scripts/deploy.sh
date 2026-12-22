#!/usr/bin/env bash
# Server update: builds the image from this checkout, replaces the container and checks it from inside.
# Run on the server after `git pull` (docs/DEPLOY.md). The build leaves the running container alone; if
# the new one does not become healthy, the previous image is started again.
set -euo pipefail
cd "$(dirname "$0")/.."

env_file="${TYPEFIGHT_ENV_FILE:-../.env}"
[[ -r "$env_file" ]] || { echo "cannot read $env_file" >&2; exit 1; }
compose=(docker compose -f deploy/compose.server.yml --env-file "$env_file")

previous=$(docker image inspect --format '{{.Id}}' typefight-app:latest 2>/dev/null || true)
"${compose[@]}" build

# The page, one of its scripts and the database, through the container's own port.
check() {
  "${compose[@]}" exec -T typefight-app node --input-type=module - <<'JS'
const base = 'http://127.0.0.1:8787';
const get = async (path) => {
  const response = await fetch(base + path, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  console.log(`PASS ${path}`);
  return response;
};
const script = /src="(\/assets\/[^"]+\.js)"/.exec(await (await get('/')).text())?.[1];
if (!script) throw new Error('/: no script');
await get(script);
await get('/health/db');
await get('/api/leaderboard?limit=1');
JS
}

if "${compose[@]}" up -d --no-build --wait --wait-timeout 90 && check; then
  echo 'Deployment healthy'
  exit 0
fi

"${compose[@]}" logs --tail 40 typefight-app >&2 || true
if [[ -n "$previous" ]]; then
  echo 'New version failed; starting the previous image again' >&2
  docker tag "$previous" typefight-app:latest
  "${compose[@]}" up -d --no-build --wait --wait-timeout 90
fi
exit 1
