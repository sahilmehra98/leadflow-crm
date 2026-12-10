import { registerEnumType } from '@nestjs/graphql';
import type * as S from '../db/schema';

/** Enum objects mirroring the Postgres enums in db/schema.ts, exposed to GraphQL. */
export const Role = { ADMIN: 'ADMIN', MEMBER: 'MEMBER' } as const satisfies Record<S.Role, S.Role>;
export type Role = S.Role;

export const DealStage = {
  LEAD: 'LEAD',
  QUALIFIED: 'QUALIFIED',
  PROPOSAL: 'PROPOSAL',
  NEGOTIATION: 'NEGOTIATION',
  WON: 'WON',
  LOST: 'LOST',
} as const satisfies Record<S.DealStage, S.DealStage>;
export type DealStage = S.DealStage;

export const TaskStatus = {
  TODO: 'TODO',
  IN_PROGRESS: 'IN_PROGRESS',
  DONE: 'DONE',
} as const satisfies Record<S.TaskStatus, S.TaskStatus>;
export type TaskStatus = S.TaskStatus;

export const TaskPriority = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
} as const satisfies Record<S.TaskPriority, S.TaskPriority>;
export type TaskPriority = S.TaskPriority;

export const ActivityType = {
  CLIENT_CREATED: 'CLIENT_CREATED',
  DEAL_CREATED: 'DEAL_CREATED',
  DEAL_STAGE_CHANGED: 'DEAL_STAGE_CHANGED',
  TASK_CREATED: 'TASK_CREATED',
  TASK_COMPLETED: 'TASK_COMPLETED',
  MEMBER_ADDED: 'MEMBER_ADDED',
} as const satisfies Record<S.ActivityType, S.ActivityType>;
export type ActivityType = S.ActivityType;

registerEnumType(Role, { name: 'Role' });
registerEnumType(DealStage, { name: 'DealStage' });
registerEnumType(TaskStatus, { name: 'TaskStatus' });
registerEnumType(TaskPriority, { name: 'TaskPriority' });
registerEnumType(ActivityType, { name: 'ActivityType' });
