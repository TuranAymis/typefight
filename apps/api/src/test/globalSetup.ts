import { databaseConfig } from '../node/config';
import { ensureDatabase } from '../node/migrate';
import { TEST_DATABASE } from './db';

/** Creates the test database, or stops the run with a hint when PostgreSQL is not running. */
export default async (): Promise<void> => {
  try {
    await ensureDatabase({ ...databaseConfig(), database: TEST_DATABASE });
  } catch (error) {
    throw new Error('PostgreSQL is not reachable. Start it with: docker compose up -d --wait', {
      cause: error,
    });
  }
};
