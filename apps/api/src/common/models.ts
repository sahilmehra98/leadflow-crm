import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import {
  ActivityType,
  DealStage,
  Role,
  TaskPriority,
  TaskStatus,
} from './enums';

@ObjectType()
export class WorkspaceModel {
  @Field(() => ID) id: string;
  @Field() name: string;
  @Field() createdAt: Date;
}

@ObjectType('User')
export class UserModel {
  @Field(() => ID) id: string;
  @Field() email: string;
  @Field() name: string;
  @Field(() => Role) role: Role;
  @Field() workspaceId: string;
  @Field() createdAt: Date;
}

@ObjectType('Client')
export class ClientModel {
  @Field(() => ID) id: string;
  @Field() name: string;
  @Field(() => String, { nullable: true }) company?: string | null;
  @Field(() => String, { nullable: true }) email?: string | null;
  @Field(() => String, { nullable: true }) phone?: string | null;
  @Field(() => String, { nullable: true }) industry?: string | null;
  @Field(() => String, { nullable: true }) notes?: string | null;
  @Field() createdAt: Date;
  @Field() updatedAt: Date;
  @Field(() => Int, { description: 'Number of open (not won/lost) deals' })
  openDeals?: number;
  @Field(() => Int, { description: 'Total value of won deals' })
  wonValue?: number;
}

@ObjectType('Deal')
export class DealModel {
  @Field(() => ID) id: string;
  @Field() title: string;
  @Field(() => Int) value: number;
  @Field(() => DealStage) stage: DealStage;
  @Field(() => Int) position: number;
  @Field(() => Date, { nullable: true }) expectedCloseDate?: Date | null;
  @Field(() => Date, { nullable: true }) closedAt?: Date | null;
  @Field() clientId: string;
  @Field(() => ClientModel) client?: ClientModel;
  @Field(() => String, { nullable: true }) ownerId?: string | null;
  @Field(() => UserModel, { nullable: true }) owner?: UserModel | null;
  @Field() createdAt: Date;
  @Field() updatedAt: Date;
}

@ObjectType('Task')
export class TaskModel {
  @Field(() => ID) id: string;
  @Field() title: string;
  @Field(() => String, { nullable: true }) description?: string | null;
  @Field(() => TaskStatus) status: TaskStatus;
  @Field(() => TaskPriority) priority: TaskPriority;
  @Field(() => Date, { nullable: true }) dueDate?: Date | null;
  @Field(() => String, { nullable: true }) assigneeId?: string | null;
  @Field(() => UserModel, { nullable: true }) assignee?: UserModel | null;
  @Field(() => String, { nullable: true }) clientId?: string | null;
  @Field(() => ClientModel, { nullable: true }) client?: ClientModel | null;
  @Field(() => String, { nullable: true }) dealId?: string | null;
  @Field(() => DealModel, { nullable: true }) deal?: DealModel | null;
  @Field() createdAt: Date;
}

@ObjectType('Activity')
export class ActivityModel {
  @Field(() => ID) id: string;
  @Field(() => ActivityType) type: ActivityType;
  @Field() message: string;
  @Field(() => UserModel, { nullable: true }) actor?: UserModel | null;
  @Field() createdAt: Date;
}
