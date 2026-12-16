import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PgConnection, type PgConfig } from './pgConnection';

/** Any fixed number: it keeps two setup runs from overlapping; closing the connection releases it. */
const SETUP_LOCK = 7_318_001;

const withConnection = async <T>(
  config: PgConfig,
  action: (connection: PgConnection) => Promise<T>,
): Promise<T> => {
  const connection = await PgConnection.connect(config);
  try {
    return await action(connection);
  } finally {
    await connection.close();
  }
};

const quoteIdentifier = (name: string): string => `"${name.replaceAll('"', '""')}"`;

/** Creates the configured database when the server does not have it yet. */
export const ensureDatabase = (config: PgConfig): Promise<void> =>
  withConnection({ ...config, database: 'postgres' }, async (connection) => {
    await connection.query('SELECT pg_advisory_lock($1)', [SETUP_LOCK]);
    const found = await connection.query('SELECT 1 AS found FROM pg_database WHERE datname = $1', [
      config.database,
    ]);
    if (found.rows.length === 0) {
      await connection.script(`CREATE DATABASE ${quoteIdentifier(config.database)}`);
    }
  });

/** Applies the new `*.sql` files of `directory` in name order, each in its own transaction. */
export const migrate = (config: PgConfig, directory: string): Promise<string[]> =>
  withConnection(config, async (connection) => {
    await connection.query('SELECT pg_advisory_lock($1)', [SETUP_LOCK]);
    await connection.script(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
         name TEXT PRIMARY KEY,
         applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
       )`,
    );
    const { rows } = await connection.query('SELECT name FROM schema_migrations');
    const applied = new Set(rows.map((row) => row['name']));
    const files = readdirSync(directory)
      .filter((file) => file.endsWith('.sql') && !applied.has(file))
      .sort();
    for (const file of files) {
      await connection.script('BEGIN');
      await connection.script(readFileSync(join(directory, file), 'utf8'));
      await connection.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
      await connection.script('COMMIT');
    }
    return files;
  });

/** Empties a schema (default `public`), including its migration history. */
export const resetSchema = (config: PgConfig, schema = 'public'): Promise<void> =>
  withConnection(config, async (connection) => {
    const name = quoteIdentifier(schema);
    await connection.script(`DROP SCHEMA IF EXISTS ${name} CASCADE; CREATE SCHEMA ${name}`);
  });

export const dropSchema = (config: PgConfig, schema: string): Promise<void> =>
  withConnection(config, (connection) =>
    connection.script(`DROP SCHEMA IF EXISTS ${quoteIdentifier(schema)} CASCADE`),
  );
