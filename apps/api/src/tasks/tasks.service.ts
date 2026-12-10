import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { Database, InjectDb } from '../db/db.module';
import { clients, deals, tasks, users } from '../db/schema';
import { ActivityService } from '../activity/activity.service';
import { AuthUser } from '../auth/current-user.decorator';
import { CreateTaskInput, TaskFilter, UpdateTaskInput } from './tasks.dto';

const withRelations = { assignee: true, client: true, deal: true } as const;

@Injectable()
export class TasksService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly activity: ActivityService,
  ) {}

  list(user: AuthUser, filter: TaskFilter = {}) {
    return this.db.query.tasks.findMany({
      where: and(
        eq(tasks.workspaceId, user.workspaceId),
        filter.status ? eq(tasks.status, filter.status) : undefined,
        filter.mine ? eq(tasks.assigneeId, user.id) : undefined,
        filter.clientId ? eq(tasks.clientId, filter.clientId) : undefined,
      ),
      // Open tasks first, then by due date (no due date last)
      orderBy: [
        sql`case when ${tasks.status} = 'DONE' then 1 else 0 end`,
        sql`${tasks.dueDate} asc nulls last`,
        desc(tasks.createdAt),
      ],
      with: withRelations,
    });
  }

  async get(user: AuthUser, id: string) {
    const task = await this.db.query.tasks.findFirst({
      where: and(eq(tasks.id, id), eq(tasks.workspaceId, user.workspaceId)),
      with: withRelations,
    });
    if (!task) throw new NotFoundException('Task not found');
    return task;
  }

  async create(user: AuthUser, input: CreateTaskInput) {
    await this.assertRefs(user, input);
    const [task] = await this.db
      .insert(tasks)
      .values({ ...input, workspaceId: user.workspaceId })
      .returning();
    await this.activity.log(
      user.workspaceId,
      user.id,
      'TASK_CREATED',
      `${user.name} created task "${task.title}"`,
    );
    return this.get(user, task.id);
  }

  async update(user: AuthUser, { id, ...data }: UpdateTaskInput) {
    const existing = await this.get(user, id);
    await this.assertRefs(user, data);
    if (Object.keys(data).length) {
      await this.db.update(tasks).set(data).where(eq(tasks.id, id));
    }
    if (existing.status !== 'DONE' && data.status === 'DONE') {
      await this.activity.log(
        user.workspaceId,
        user.id,
        'TASK_COMPLETED',
        `${user.name} completed "${existing.title}"`,
      );
    }
    return this.get(user, id);
  }

  async remove(user: AuthUser, id: string) {
    await this.get(user, id);
    await this.db.delete(tasks).where(eq(tasks.id, id));
    return true;
  }

  /** Makes sure linked records belong to the caller's workspace. */
  private async assertRefs(
    user: AuthUser,
    refs: { assigneeId?: string; clientId?: string; dealId?: string },
  ) {
    const ws = user.workspaceId;
    if (refs.assigneeId) {
      const [r] = await this.db.select({ id: users.id }).from(users)
        .where(and(eq(users.id, refs.assigneeId), eq(users.workspaceId, ws)));
      if (!r) throw new BadRequestException('Assignee not found in this workspace');
    }
    if (refs.clientId) {
      const [r] = await this.db.select({ id: clients.id }).from(clients)
        .where(and(eq(clients.id, refs.clientId), eq(clients.workspaceId, ws)));
      if (!r) throw new BadRequestException('Client not found in this workspace');
    }
    if (refs.dealId) {
      const [r] = await this.db.select({ id: deals.id }).from(deals)
        .where(and(eq(deals.id, refs.dealId), eq(deals.workspaceId, ws)));
      if (!r) throw new BadRequestException('Deal not found in this workspace');
    }
  }
}
