import type { PgConfig } from './pgConnection';

/** The database of `docker-compose.yml`; the password is a local-only default. */
export const LOCAL_DATABASE_URL = 'postgres://typefight:typefight@127.0.0.1:54340/typefight';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * Reads DATABASE_URL (default: the Docker database). DATABASE_NAME swaps only the database, which is
 * how the tests stay out of the development data. Only this machine is accepted: the client has no
 * TLS, and development must never reach a remote database.
 */
export const databaseConfig = (env: Record<string, string | undefined> = process.env): PgConfig => {
  const url = new URL(env['DATABASE_URL'] || LOCAL_DATABASE_URL);
  if (url.protocol !== 'postgres:' && url.protocol !== 'postgresql:') {
    throw new Error('DATABASE_URL must start with postgres://');
  }
  if (!LOCAL_HOSTS.has(url.hostname)) {
    throw new Error('DATABASE_URL must point to this machine (localhost)');
  }
  const database = env['DATABASE_NAME'] || decodeURIComponent(url.pathname.slice(1));
  if (!database) throw new Error('DATABASE_URL must name a database');
  return {
    host: url.hostname.replace(/^\[|\]$/g, ''),
    port: Number(url.port || 5432),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database,
  };
};
