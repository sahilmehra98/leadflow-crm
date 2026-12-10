import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, desc, eq, ne } from 'drizzle-orm';
import { Database, InjectDb } from '../db/db.module';
import { clients, deals, DealStage, users } from '../db/schema';
import { ActivityService } from '../activity/activity.service';
import { AuthUser } from '../auth/current-user.decorator';
import { CreateDealInput, MoveDealInput, UpdateDealInput } from './deals.dto';

const STAGE_LABEL: Record<DealStage, string> = {
  LEAD: 'Lead',
  QUALIFIED: 'Qualified',
  PROPOSAL: 'Proposal',
  NEGOTIATION: 'Negotiation',
  WON: 'Won',
  LOST: 'Lost',
};

const isClosed = (stage: DealStage) => stage === 'WON' || stage === 'LOST';

@Injectable()
export class DealsService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly activity: ActivityService,
  ) {}

  list(user: AuthUser, clientId?: string) {
    return this.db.query.deals.findMany({
      where: and(
        eq(deals.workspaceId, user.workspaceId),
        clientId ? eq(deals.clientId, clientId) : undefined,
      ),
      orderBy: [asc(deals.position), desc(deals.createdAt)],
      with: { client: true, owner: true },
    });
  }

  async get(user: AuthUser, id: string) {
    const deal = await this.db.query.deals.findFirst({
      where: and(eq(deals.id, id), eq(deals.workspaceId, user.workspaceId)),
      with: { client: true, owner: true },
    });
    if (!deal) throw new NotFoundException('Deal not found');
    return deal;
  }

  async create(user: AuthUser, input: CreateDealInput) {
    await this.assertInWorkspace(user, input.clientId, input.ownerId);
    const stage = input.stage ?? 'LEAD';
    const column = await this.db
      .select({ id: deals.id })
      .from(deals)
      .where(and(eq(deals.workspaceId, user.workspaceId), eq(deals.stage, stage)));
    const [deal] = await this.db
      .insert(deals)
      .values({
        ...input,
        stage,
        ownerId: input.ownerId ?? user.id,
        position: column.length,
        closedAt: isClosed(stage) ? new Date() : null,
        workspaceId: user.workspaceId,
      })
      .returning();
    await this.activity.log(
      user.workspaceId,
      user.id,
      'DEAL_CREATED',
      `${user.name} created deal "${deal.title}" ($${deal.value.toLocaleString('en-US')})`,
    );
    return this.get(user, deal.id);
  }

  async update(user: AuthUser, { id, stage, ...data }: UpdateDealInput) {
    const existing = await this.get(user, id);
    await this.assertInWorkspace(user, data.clientId, data.ownerId);
    if (Object.keys(data).length) {
      await this.db.update(deals).set(data).where(eq(deals.id, id));
    }
    if (stage && stage !== existing.stage) {
      return this.move(user, { id, stage, position: Number.MAX_SAFE_INTEGER });
    }
    return this.get(user, id);
  }

  /**
   * Moves a deal to a stage/position (drag-and-drop on the pipeline board) and
   * re-numbers the affected columns so positions stay contiguous.
   */
  async move(user: AuthUser, input: MoveDealInput) {
    const deal = await this.get(user, input.id);
    const from = deal.stage;
    const to = input.stage;
    const ws = user.workspaceId;

    await this.db.transaction(async (tx) => {
      const target = await tx
        .select({ id: deals.id })
        .from(deals)
        .where(and(eq(deals.workspaceId, ws), eq(deals.stage, to), ne(deals.id, deal.id)))
        .orderBy(asc(deals.position));
      const index = Math.min(input.position, target.length);
      const ordered = [...target.slice(0, index), { id: deal.id }, ...target.slice(index)];

      for (const [i, row] of ordered.entries()) {
        if (row.id === deal.id) {
          await tx
            .update(deals)
            .set({
              stage: to,
              position: i,
              closedAt: isClosed(to) ? (deal.closedAt ?? new Date()) : null,
            })
            .where(eq(deals.id, row.id));
        } else {
          await tx.update(deals).set({ position: i }).where(eq(deals.id, row.id));
        }
      }

      if (from !== to) {
        const source = await tx
          .select({ id: deals.id })
          .from(deals)
          .where(and(eq(deals.workspaceId, ws), eq(deals.stage, from)))
          .orderBy(asc(deals.position));
        for (const [i, row] of source.entries()) {
          await tx.update(deals).set({ position: i }).where(eq(deals.id, row.id));
        }
      }
    });

    if (from !== to) {
      await this.activity.log(
        ws,
        user.id,
        'DEAL_STAGE_CHANGED',
        `${user.name} moved "${deal.title}" from ${STAGE_LABEL[from]} to ${STAGE_LABEL[to]}`,
      );
    }
    return this.get(user, deal.id);
  }

  async remove(user: AuthUser, id: string) {
    await this.get(user, id);
    await this.db.delete(deals).where(eq(deals.id, id));
    return true;
  }

  private async assertInWorkspace(user: AuthUser, clientId?: string, ownerId?: string) {
    if (clientId) {
      const [c] = await this.db
        .select({ id: clients.id })
        .from(clients)
        .where(and(eq(clients.id, clientId), eq(clients.workspaceId, user.workspaceId)));
      if (!c) throw new BadRequestException('Client not found in this workspace');
    }
    if (ownerId) {
      const [u] = await this.db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.id, ownerId), eq(users.workspaceId, user.workspaceId)));
      if (!u) throw new BadRequestException('Owner not found in this workspace');
    }
  }
}
