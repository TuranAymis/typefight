// Production entry point (Dockerfile, docs/DEPLOY.md): applies the new migrations, then serves the API
// and the built web app from one Node.js process.
import { createServer } from 'node:http';
import { containerDatabaseConfig } from './config';
import { createHandler } from './handler';
import { toRequestListener } from './http';
import { migrate } from './migrate';
import { PostgresDatabase } from './postgres';
import type { Env } from '../types';
import { webApp } from './web';

const SHUTDOWN_LIMIT_MS = 10_000;

const required = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
};

const config = containerDatabaseConfig(process.env);
const web = webApp(required('WEB_ROOT'));
for (const file of await migrate(config, required('MIGRATIONS_DIR')))
  console.log(`Applied ${file}`);

const database = new PostgresDatabase(config);
const env: Env = {
  DB: database,
  METRICS_TOKEN: process.env['METRICS_TOKEN'] ?? '',
  ALLOWED_ORIGINS: process.env['ALLOWED_ORIGINS'] ?? '',
};
const server = createServer(toRequestListener(createHandler(env, web)));
const port = Number(process.env['PORT'] || 8787);
server.listen(port, () => console.log(`TypeFight server on port ${port}`));

const stop = () => {
  setTimeout(() => process.exit(1), SHUTDOWN_LIMIT_MS).unref();
  server.close(async () => {
    await database.close();
    process.exit(0);
  });
  server.closeIdleConnections();
};
process.once('SIGINT', stop);
process.once('SIGTERM', stop);
