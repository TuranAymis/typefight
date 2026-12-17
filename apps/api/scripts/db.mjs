// Usage: node scripts/db.mjs migrate | reset
import { createRuntime, loadEnv, migrationsDir } from './runtime.mjs';

const command = process.argv[2];
if (command !== 'migrate' && command !== 'reset') {
  console.error('Usage: node scripts/db.mjs migrate | reset');
  process.exit(1);
}

loadEnv();
const runtime = await createRuntime();
try {
  const { databaseConfig } = await runtime.ssrLoadModule('/src/node/config.ts');
  const { ensureDatabase, migrate, resetSchema } =
    await runtime.ssrLoadModule('/src/node/migrate.ts');
  const config = databaseConfig();
  await ensureDatabase(config);
  if (command === 'reset') {
    await resetSchema(config);
    console.log(`Emptied database "${config.database}"`);
  }
  const applied = await migrate(config, migrationsDir);
  for (const file of applied) console.log(`Applied ${file}`);
  console.log(`Database "${config.database}" is up to date (${applied.length} new migrations)`);
} catch (error) {
  console.error(`Database ${command} failed: ${error.message || error.code}`);
  console.error('Is PostgreSQL running? Start it with: docker compose up -d --wait');
  process.exitCode = 1;
} finally {
  await runtime.close();
}
