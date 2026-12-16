// Local API server: the same Hono app as the Worker, on Node with the Docker PostgreSQL database.
import { createServer } from 'node:http';
import { createRuntime, loadEnv } from './runtime.mjs';

loadEnv();
const port = Number(process.env.API_PORT || 8787);
const runtime = await createRuntime();
const { databaseConfig } = await runtime.ssrLoadModule('/src/node/config.ts');
const { PostgresDatabase } = await runtime.ssrLoadModule('/src/node/postgres.ts');
const { toRequestListener } = await runtime.ssrLoadModule('/src/node/http.ts');

const database = new PostgresDatabase(databaseConfig());
const { METRICS_TOKEN, ALLOWED_ORIGINS, DISABLE_PLAYER_LIMIT } = process.env;
const env = { DB: database, METRICS_TOKEN, ALLOWED_ORIGINS, DISABLE_PLAYER_LIMIT };

const server = createServer(
  toRequestListener(async (request) => {
    // Loaded per request: Vite returns the cached module until a source file changes.
    const { default: app } = await runtime.ssrLoadModule('/src/index.ts');
    return app.fetch(request, env);
  }),
);
server.listen(port, '127.0.0.1', () => console.log(`API ready on http://127.0.0.1:${port}`));

const stop = () => {
  server.close(async () => {
    await Promise.all([database.close(), runtime.close()]);
    process.exit(0);
  });
  server.closeAllConnections();
};
process.once('SIGINT', stop);
process.once('SIGTERM', stop);
