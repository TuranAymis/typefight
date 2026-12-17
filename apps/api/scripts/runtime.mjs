import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const envFile = fileURLToPath(new URL('../../../.env', import.meta.url));

export const migrationsDir = fileURLToPath(new URL('../migrations-postgres/', import.meta.url));

/** Variables that are already set win over the repository's `.env`. */
export const loadEnv = () => {
  if (existsSync(envFile)) process.loadEnvFile(envFile);
};

/** Vite runs the TypeScript sources in Node, so the API needs no build step or extra runtime package. */
export const createRuntime = () =>
  createServer({
    root,
    configFile: false,
    appType: 'custom',
    logLevel: 'warn',
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false, ws: false },
  });
