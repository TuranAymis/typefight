import type { PgConfig } from './pgConnection';

/** The database of `docker-compose.yml`; the password is a local-only default. */
export const LOCAL_DATABASE_URL = 'postgres://typefight:typefight@127.0.0.1:54340/typefight';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

const parse = (
  value: string,
  databaseName: string | undefined,
  hostAllowed: (hostname: string) => boolean,
  hostRule: string,
): PgConfig => {
  const url = new URL(value);
  if (url.protocol !== 'postgres:' && url.protocol !== 'postgresql:') {
    throw new Error('DATABASE_URL must start with postgres://');
  }
  if (!hostAllowed(url.hostname)) throw new Error(`DATABASE_URL must point to ${hostRule}`);
  const database = databaseName || decodeURIComponent(url.pathname.slice(1));
  if (!database) throw new Error('DATABASE_URL must name a database');
  return {
    host: url.hostname.replace(/^\[|\]$/g, ''),
    port: Number(url.port || 5432),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database,
  };
};

/**
 * Reads DATABASE_URL (default: the Docker database). DATABASE_NAME swaps only the database, which is
 * how the tests stay out of the development data. Only this machine is accepted: the client has no
 * TLS, and development must never reach a remote database.
 */
export const databaseConfig = (env: Record<string, string | undefined> = process.env): PgConfig =>
  parse(
    env['DATABASE_URL'] || LOCAL_DATABASE_URL,
    env['DATABASE_NAME'],
    (hostname) => LOCAL_HOSTS.has(hostname),
    'this machine (localhost)',
  );

/**
 * The production server's DATABASE_URL: no default, and the host must be a container name (a single
 * label that starts with a letter). Such a name resolves only on the private Docker network the two
 * containers share, so the connection without TLS never leaves the server.
 */
export const containerDatabaseConfig = (env: Record<string, string | undefined>): PgConfig => {
  const url = env['DATABASE_URL'];
  if (!url) throw new Error('DATABASE_URL is not set');
  return parse(url, undefined, (hostname) => /^[a-z][a-z0-9_-]*$/i.test(hostname), 'a container');
};
