/**
 * Applies pending SQL migrations from ./drizzle.
 *   npm run db:migrate          (development)
 *   node dist/db/migrate.js     (production, after build)
 */
import 'dotenv/config';
import { join } from 'path';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { createPool } from './db.module';

async function main() {
  const pool = createPool();
  await migrate(drizzle(pool), {
    migrationsFolder: join(__dirname, '..', '..', 'drizzle'),
  });
  await pool.end();
  console.log('Migrations applied');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
