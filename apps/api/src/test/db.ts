import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import type { Database, SqlValue } from '../db';
import { databaseConfig } from '../node/config';
import { dropSchema, migrate, resetSchema } from '../node/migrate';
import type { PgConfig } from '../node/pgConnection';
import { PostgresDatabase } from '../node/postgres';

/** Separate from the development database, so a test run never touches local play data. */
export const TEST_DATABASE = 'typefight_test';

/** `npm run test:d1` runs the same tests on the D1 stand-in: the deployed Worker still uses D1. */
export const usesD1 = process.env['TEST_DB'] === 'd1';

const migrationsDir = fileURLToPath(new URL('../../migrations-postgres/', import.meta.url));

type Row = Record<string, SqlValue>;

/** Direct database access for arranging and checking rows. */
interface RawDb {
  prepare(sql: string): {
    get(...values: SqlValue[]): Promise<Row | undefined>;
    all(...values: SqlValue[]): Promise<Row[]>;
    run(...values: SqlValue[]): Promise<void>;
  };
}

export interface TestDb {
  readonly database: Database;
  readonly raw: RawDb;
}

const toRaw = (database: Database): RawDb => ({
  prepare: (sql) => {
    const statement = database.prepare(sql);
    return {
      get: async (...values) => (await statement.bind(...values).first<Row>()) ?? undefined,
      all: async (...values) => (await statement.bind(...values).all<Row>()).results,
      run: async (...values) => {
        await statement.bind(...values).run();
      },
    };
  },
});

// Vitest loads this module once per test file, so every file gets its own schema.
let schemaConfig: (PgConfig & { readonly schema: string }) | undefined;
let postgres: PostgresDatabase | undefined;

const TRUNCATE_ALL = `TRUNCATE players, sessions, duels, badges, recovery_attempts,
  cursor_effect_attempts, analytics_events RESTART IDENTITY CASCADE`;

/** An empty database with the real migrations applied, so schema drift fails tests. */
export const createTestDb = async (): Promise<TestDb> => {
  if (usesD1) {
    const { createD1 } = await import('./d1');
    const database = createD1();
    return { database, raw: toRaw(database) };
  }
  if (postgres) {
    await postgres.prepare(TRUNCATE_ALL).run();
  } else {
    const schema = `test_${randomUUID().replaceAll('-', '')}`;
    schemaConfig = { ...databaseConfig(), database: TEST_DATABASE, schema };
    await resetSchema(schemaConfig, schema);
    await migrate(schemaConfig, migrationsDir);
    postgres = new PostgresDatabase(schemaConfig);
  }
  return { database: postgres, raw: toRaw(postgres) };
};

/** Call in `afterAll` of every file that uses `createTestDb`. */
export const closeTestDb = async (): Promise<void> => {
  await postgres?.close();
  if (schemaConfig) await dropSchema(schemaConfig, schemaConfig.schema);
  postgres = undefined;
  schemaConfig = undefined;
};
