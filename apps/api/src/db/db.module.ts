import { Global, Inject, Injectable, Module, OnModuleDestroy } from '@nestjs/common';
import { drizzle, NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

export type Database = NodePgDatabase<typeof schema>;
export const DB = Symbol('DB');
/** Inject the Drizzle database: `constructor(@InjectDb() private db: Database)` */
export const InjectDb = () => Inject(DB);

export function createPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL is not set');
  return new Pool({
    connectionString,
    // Managed Postgres (Neon, Render, Supabase) requires TLS.
    ssl: /sslmode=require/.test(connectionString) ? { rejectUnauthorized: false } : undefined,
    max: 10,
  });
}

@Injectable()
class PoolCloser implements OnModuleDestroy {
  constructor(@Inject('PG_POOL') private readonly pool: Pool) {}
  async onModuleDestroy() {
    await this.pool.end();
  }
}

@Global()
@Module({
  providers: [
    { provide: 'PG_POOL', useFactory: createPool },
    {
      provide: DB,
      inject: ['PG_POOL'],
      useFactory: (pool: Pool) => drizzle(pool, { schema }),
    },
    PoolCloser,
  ],
  exports: [DB],
})
export class DbModule {}
