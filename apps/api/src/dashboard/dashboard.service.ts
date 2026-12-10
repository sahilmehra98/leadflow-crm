import { Injectable } from '@nestjs/common';
import { and, count, eq, gte, lt, ne, sum } from 'drizzle-orm';
import { Database, InjectDb } from '../db/db.module';
import { clients, deals, DealStage, dealStageEnum, tasks } from '../db/schema';
import { ActivityService } from '../activity/activity.service';
import { AuthUser } from '../auth/current-user.decorator';

const OPEN: DealStage[] = ['LEAD', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION'];

@Injectable()
export class DashboardService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly activity: ActivityService,
  ) {}

  async stats(user: AuthUser) {
    const ws = user.workspaceId;
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [grouped, wonRecent, [clientCount], [openTaskCount], [overdueCount], recentActivity] =
      await Promise.all([
        this.db
          .select({ stage: deals.stage, count: count(), value: sum(deals.value).mapWith(Number) })
          .from(deals)
          .where(eq(deals.workspaceId, ws))
          .groupBy(deals.stage),
        this.db
          .select({ value: deals.value, closedAt: deals.closedAt })
          .from(deals)
          .where(and(eq(deals.workspaceId, ws), eq(deals.stage, 'WON'), gte(deals.closedAt, sixMonthsAgo))),
        this.db.select({ n: count() }).from(clients).where(eq(clients.workspaceId, ws)),
        this.db
          .select({ n: count() })
          .from(tasks)
          .where(and(eq(tasks.workspaceId, ws), ne(tasks.status, 'DONE'))),
        this.db
          .select({ n: count() })
          .from(tasks)
          .where(and(eq(tasks.workspaceId, ws), ne(tasks.status, 'DONE'), lt(tasks.dueDate, now))),
        this.activity.recent(ws, 8),
      ]);

    const byStage = dealStageEnum.enumValues.map((stage) => {
      const g = grouped.find((x) => x.stage === stage);
      return { stage, count: g?.count ?? 0, value: g?.value ?? 0 };
    });
    const open = byStage.filter((s) => OPEN.includes(s.stage));
    const won = byStage.find((s) => s.stage === 'WON')!.count;
    const lost = byStage.find((s) => s.stage === 'LOST')!.count;

    const revenueByMonth = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
      const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const total = wonRecent
        .filter((deal) => deal.closedAt && sameMonth(deal.closedAt, d))
        .reduce((acc, deal) => acc + deal.value, 0);
      return { month, won: total };
    });

    return {
      pipelineValue: open.reduce((acc, s) => acc + s.value, 0),
      openDeals: open.reduce((acc, s) => acc + s.count, 0),
      wonThisMonth: wonRecent
        .filter((d) => d.closedAt && d.closedAt >= monthStart)
        .reduce((acc, d) => acc + d.value, 0),
      winRate: won + lost === 0 ? 0 : Math.round((won / (won + lost)) * 1000) / 10,
      totalClients: clientCount.n,
      openTasks: openTaskCount.n,
      overdueTasks: overdueCount.n,
      byStage,
      revenueByMonth,
      recentActivity,
    };
  }
}

function sameMonth(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}
