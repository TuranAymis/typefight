import { defineConfig } from 'vitest/config';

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
