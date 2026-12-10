import { Field, Float, Int, ObjectType } from '@nestjs/graphql';
import { DealStage } from '../common/enums';
import { ActivityModel } from '../common/models';

@ObjectType()
export class StageSummary {
  @Field(() => DealStage) stage: DealStage;
  @Field(() => Int) count: number;
  @Field(() => Int) value: number;
}

@ObjectType()
export class MonthlyRevenue {
  @Field({ description: 'YYYY-MM' }) month: string;
  @Field(() => Int) won: number;
}

@ObjectType()
export class DashboardStats {
  @Field(() => Int, { description: 'Value of all open deals' }) pipelineValue: number;
  @Field(() => Int) openDeals: number;
  @Field(() => Int, { description: 'Value of deals won this calendar month' }) wonThisMonth: number;
  @Field(() => Float, { description: 'Won / (won + lost), 0-100' }) winRate: number;
  @Field(() => Int) totalClients: number;
  @Field(() => Int) openTasks: number;
  @Field(() => Int) overdueTasks: number;
  @Field(() => [StageSummary]) byStage: StageSummary[];
  @Field(() => [MonthlyRevenue]) revenueByMonth: MonthlyRevenue[];
  @Field(() => [ActivityModel]) recentActivity: ActivityModel[];
}
