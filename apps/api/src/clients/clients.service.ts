import { Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq, ilike, or, sql, SQL } from 'drizzle-orm';
import { Database, InjectDb } from '../db/db.module';
import { clients, deals } from '../db/schema';
import { ActivityService } from '../activity/activity.service';
import { AuthUser } from '../auth/current-user.decorator';
import { CreateClientInput, UpdateClientInput } from './clients.dto';

@Injectable()
export class ClientsService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly activity: ActivityService,
  ) {}

  /** Clients with open-deal count and won value, newest first. */
  list(user: AuthUser, search?: string) {
    const filters: SQL[] = [eq(clients.workspaceId, user.workspaceId)];
    const q = search?.trim();
    if (q) {
      const like = `%${q}%`;
      filters.push(
        or(ilike(clients.name, like), ilike(clients.company, like), ilike(clients.email, like))!,
      );
    }
    return this.db
      .select({
        id: clients.id,
        name: clients.name,
        company: clients.company,
        email: clients.email,
        phone: clients.phone,
        industry: clients.industry,
        notes: clients.notes,
        createdAt: clients.createdAt,
        updatedAt: clients.updatedAt,
        openDeals: sql<number>`count(${deals.id}) filter (where ${deals.stage} not in ('WON','LOST'))`.mapWith(Number),
        wonValue: sql<number>`coalesce(sum(${deals.value}) filter (where ${deals.stage} = 'WON'), 0)`.mapWith(Number),
      })
      .from(clients)
      .leftJoin(deals, eq(deals.clientId, clients.id))
      .where(and(...filters))
      .groupBy(clients.id)
      .orderBy(desc(clients.createdAt));
  }

  async get(user: AuthUser, id: string) {
    const [client] = await this.db
      .select()
      .from(clients)
      .where(and(eq(clients.id, id), eq(clients.workspaceId, user.workspaceId)));
    if (!client) throw new NotFoundException('Client not found');
    return client;
  }

  async create(user: AuthUser, input: CreateClientInput) {
    const [client] = await this.db
      .insert(clients)
      .values({ ...input, workspaceId: user.workspaceId })
      .returning();
    await this.activity.log(
      user.workspaceId,
      user.id,
      'CLIENT_CREATED',
      `${user.name} added client ${client.company ?? client.name}`,
    );
    return client;
  }

  async update(user: AuthUser, { id, ...data }: UpdateClientInput) {
    await this.get(user, id);
    const [client] = await this.db.update(clients).set(data).where(eq(clients.id, id)).returning();
    return client;
  }

  async remove(user: AuthUser, id: string) {
    await this.get(user, id);
    await this.db.delete(clients).where(eq(clients.id, id));
    return true;
  }
}
