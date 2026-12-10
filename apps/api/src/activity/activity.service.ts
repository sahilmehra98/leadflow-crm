import { Injectable } from '@nestjs/common';
import { desc, eq } from 'drizzle-orm';
import { Database, InjectDb } from '../db/db.module';
import { activities, ActivityType } from '../db/schema';

/** Writes the workspace activity feed shown on the dashboard. */
@Injectable()
export class ActivityService {
  constructor(@InjectDb() private readonly db: Database) {}

  async log(workspaceId: string, actorId: string | null, type: ActivityType, message: string) {
    await this.db.insert(activities).values({ workspaceId, actorId, type, message });
  }

  recent(workspaceId: string, limit = 10) {
    return this.db.query.activities.findMany({
      where: eq(activities.workspaceId, workspaceId),
      orderBy: desc(activities.createdAt),
      limit,
      with: { actor: true },
    });
  }
}
