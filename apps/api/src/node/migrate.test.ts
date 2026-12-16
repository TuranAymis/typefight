import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TEST_DATABASE } from '../test/db';
import { databaseConfig } from './config';
import { dropSchema, ensureDatabase, migrate, resetSchema } from './migrate';
import { PgConnection } from './pgConnection';

const schema = `test_${randomUUID().replaceAll('-', '')}`;
const config = { ...databaseConfig(), database: TEST_DATABASE, schema };
let directory: string;

const tables = async (): Promise<unknown[]> => {
  const connection = await PgConnection.connect(config);
  const { rows } = await connection.query(
    'SELECT tablename FROM pg_tables WHERE schemaname = $1 ORDER BY tablename',
    [schema],
  );
  await connection.close();
  return rows.map((row) => row['tablename']);
};

beforeEach(async () => {
  directory = mkdtempSync(join(tmpdir(), 'typefight-migrate-'));
  await resetSchema(config, schema);
});
afterEach(async () => {
  rmSync(directory, { recursive: true });
  await dropSchema(config, schema);
});

describe('ensureDatabase', () => {
  it('creates a missing database once when runs overlap', async () => {
    const created = { ...databaseConfig(), database: `typefight_${schema}` };
    await Promise.all([1, 2, 3, 4].map(() => ensureDatabase(created)));
    const connection = await PgConnection.connect({ ...created, database: 'postgres' });
    const { rows } = await connection.query('SELECT datname FROM pg_database WHERE datname = $1', [
      created.database,
    ]);
    await connection.script(`DROP DATABASE ${created.database}`);
    await connection.close();
    expect(rows).toHaveLength(1);
  });
});

describe('migrate', () => {
  it('applies new files in order, once', async () => {
    writeFileSync(join(directory, '0002_b.sql'), 'ALTER TABLE a ADD COLUMN extra TEXT;');
    writeFileSync(join(directory, '0001_a.sql'), 'CREATE TABLE a (id TEXT);');
    expect(await migrate(config, directory)).toEqual(['0001_a.sql', '0002_b.sql']);
    expect(await migrate(config, directory)).toEqual([]);
    writeFileSync(join(directory, '0003_c.sql'), 'CREATE TABLE c (id TEXT);');
    expect(await migrate(config, directory)).toEqual(['0003_c.sql']);
  });

  it('applies each file once when two runs overlap', async () => {
    writeFileSync(join(directory, '0001_a.sql'), 'CREATE TABLE a (id TEXT);');
    const runs = await Promise.all([migrate(config, directory), migrate(config, directory)]);
    expect(runs.flat()).toEqual(['0001_a.sql']);
  });

  it('leaves nothing behind from a file that fails halfway', async () => {
    writeFileSync(join(directory, '0001_a.sql'), 'CREATE TABLE a (id TEXT); SELECT missing;');
    await expect(migrate(config, directory)).rejects.toMatchObject({ code: '42703' });
    expect(await tables()).toEqual(['schema_migrations']);
  });
});
