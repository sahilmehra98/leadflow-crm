import { createId } from '@paralleldrive/cuid2';
import { relations } from 'drizzle-orm';
import {
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const roleEnum = pgEnum('role', ['ADMIN', 'MEMBER']);
export const dealStageEnum = pgEnum('deal_stage', [
  'LEAD',
  'QUALIFIED',
  'PROPOSAL',
  'NEGOTIATION',
  'WON',
  'LOST',
]);
export const taskStatusEnum = pgEnum('task_status', ['TODO', 'IN_PROGRESS', 'DONE']);
export const taskPriorityEnum = pgEnum('task_priority', ['LOW', 'MEDIUM', 'HIGH']);
export const activityTypeEnum = pgEnum('activity_type', [
  'CLIENT_CREATED',
  'DEAL_CREATED',
  'DEAL_STAGE_CHANGED',
  'TASK_CREATED',
  'TASK_COMPLETED',
  'MEMBER_ADDED',
]);

const id = () => text('id').primaryKey().$defaultFn(() => createId());
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/** A workspace (tenant). Every record belongs to exactly one workspace. */
export const workspaces = pgTable('workspaces', {
  id: id(),
  name: text('name').notNull(),
  createdAt: createdAt(),
});

export const users = pgTable(
  'users',
  {
    id: id(),
    email: text('email').notNull().unique(),
    name: text('name').notNull(),
    passwordHash: text('password_hash').notNull(),
    role: roleEnum('role').notNull().default('MEMBER'),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  (t) => [index('users_workspace_idx').on(t.workspaceId)],
);

export const clients = pgTable(
  'clients',
  {
    id: id(),
    name: text('name').notNull(),
    company: text('company'),
    email: text('email'),
    phone: text('phone'),
    industry: text('industry'),
    notes: text('notes'),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('clients_workspace_idx').on(t.workspaceId)],
);

export const deals = pgTable(
  'deals',
  {
    id: id(),
    title: text('title').notNull(),
    /** Whole currency units (USD). */
    value: integer('value').notNull().default(0),
    stage: dealStageEnum('stage').notNull().default('LEAD'),
    /** Ordering inside a pipeline column. */
    position: integer('position').notNull().default(0),
    expectedCloseDate: timestamp('expected_close_date', { withTimezone: true }),
    closedAt: timestamp('closed_at', { withTimezone: true }),
    clientId: text('client_id')
      .notNull()
      .references(() => clients.id, { onDelete: 'cascade' }),
    ownerId: text('owner_id').references(() => users.id, { onDelete: 'set null' }),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('deals_workspace_stage_idx').on(t.workspaceId, t.stage)],
);

export const tasks = pgTable(
  'tasks',
  {
    id: id(),
    title: text('title').notNull(),
    description: text('description'),
    status: taskStatusEnum('status').notNull().default('TODO'),
    priority: taskPriorityEnum('priority').notNull().default('MEDIUM'),
    dueDate: timestamp('due_date', { withTimezone: true }),
    assigneeId: text('assignee_id').references(() => users.id, { onDelete: 'set null' }),
    clientId: text('client_id').references(() => clients.id, { onDelete: 'set null' }),
    dealId: text('deal_id').references(() => deals.id, { onDelete: 'set null' }),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('tasks_workspace_status_idx').on(t.workspaceId, t.status)],
);

export const activities = pgTable(
  'activities',
  {
    id: id(),
    type: activityTypeEnum('type').notNull(),
    message: text('message').notNull(),
    actorId: text('actor_id').references(() => users.id, { onDelete: 'set null' }),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  (t) => [index('activities_workspace_created_idx').on(t.workspaceId, t.createdAt)],
);

// Relations power the `db.query.*.findMany({ with: ... })` API.
export const workspacesRelations = relations(workspaces, ({ many }) => ({
  users: many(users),
  clients: many(clients),
}));
export const usersRelations = relations(users, ({ one }) => ({
  workspace: one(workspaces, { fields: [users.workspaceId], references: [workspaces.id] }),
}));
export const clientsRelations = relations(clients, ({ many }) => ({
  deals: many(deals),
}));
export const dealsRelations = relations(deals, ({ one }) => ({
  client: one(clients, { fields: [deals.clientId], references: [clients.id] }),
  owner: one(users, { fields: [deals.ownerId], references: [users.id] }),
}));
export const tasksRelations = relations(tasks, ({ one }) => ({
  assignee: one(users, { fields: [tasks.assigneeId], references: [users.id] }),
  client: one(clients, { fields: [tasks.clientId], references: [clients.id] }),
  deal: one(deals, { fields: [tasks.dealId], references: [deals.id] }),
}));
export const activitiesRelations = relations(activities, ({ one }) => ({
  actor: one(users, { fields: [activities.actorId], references: [users.id] }),
}));

export type Role = (typeof roleEnum.enumValues)[number];
export type DealStage = (typeof dealStageEnum.enumValues)[number];
export type TaskStatus = (typeof taskStatusEnum.enumValues)[number];
export type TaskPriority = (typeof taskPriorityEnum.enumValues)[number];
export type ActivityType = (typeof activityTypeEnum.enumValues)[number];
