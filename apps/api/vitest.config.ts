import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// The same .env as the dev server and the migration commands; the test workers inherit it.
const envFile = fileURLToPath(new URL('../../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

// `vitest --mode d1` runs the same tests on the D1 stand-in instead of PostgreSQL (see src/test/db.ts).
export default defineConfig(({ mode }) => ({
  test: {
    include: ['src/**/*.test.ts'],
    ...(mode === 'd1'
      ? {
          env: { TEST_DB: 'd1' },
          exclude: ['src/node/postgres.test.ts', 'src/node/migrate.test.ts'],
        }
      : { globalSetup: './src/test/globalSetup.ts' }),
    testTimeout: 15_000,
  },
}));
