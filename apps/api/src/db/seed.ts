/**
 * Seeds the public demo workspace. Safe to re-run: it deletes the previous
 * demo workspace first, so it also works as a "reset demo data" command.
 *
 *   npm run db:seed                    reset the demo data
 *   node dist/db/seed.js --if-empty    only seed when the demo user doesn't exist
 *                                      (runs on every production start)
 */
import 'dotenv/config';
import * as bcrypt from 'bcryptjs';
import { eq, inArray } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { createPool } from './db.module';
import * as schema from './schema';
import {
  activities,
  ActivityType,
  clients,
  deals,
  DealStage,
  Role,
  TaskPriority,
  tasks,
  TaskStatus,
  users,
  workspaces,
} from './schema';

const DEMO_EMAIL = 'demo@leadflow.app';
const DEMO_PASSWORD = 'demo1234';
const WORKSPACE = 'Northwind Digital';

const day = 24 * 60 * 60 * 1000;
const daysFromNow = (n: number) => new Date(Date.now() + n * day);

const team: { name: string; email: string; role: Role }[] = [
  { name: 'Alex Morgan', email: DEMO_EMAIL, role: 'ADMIN' },
  { name: 'Priya Shah', email: 'priya@leadflow.app', role: 'ADMIN' },
  { name: 'Daniel Okafor', email: 'daniel@leadflow.app', role: 'MEMBER' },
  { name: 'Sofia Rossi', email: 'sofia@leadflow.app', role: 'MEMBER' },
];

const clientRows = [
  { name: 'Emma Clarke', company: 'Brightside Dental', industry: 'Healthcare', email: 'emma@brightsidedental.example', phone: '+1 415 555 0142' },
  { name: 'Liam Turner', company: 'Turner & Co. Realty', industry: 'Real Estate', email: 'liam@turnerrealty.example', phone: '+1 312 555 0188' },
  { name: 'Aisha Rahman', company: 'GreenLeaf Organics', industry: 'E-commerce', email: 'aisha@greenleaf.example', phone: '+44 20 7946 0321' },
  { name: 'Noah Fischer', company: 'Alpine Fitness', industry: 'Fitness', email: 'noah@alpinefit.example', phone: '+49 30 5555 0199' },
  { name: 'Olivia Bennett', company: 'Bennett Law Group', industry: 'Legal', email: 'olivia@bennettlaw.example', phone: '+1 646 555 0110' },
  { name: 'Mateo Garcia', company: 'Casa Verde Restaurants', industry: 'Hospitality', email: 'mateo@casaverde.example', phone: '+34 91 555 0147' },
  { name: 'Chloe Martin', company: 'Lumen Studio', industry: 'Design', email: 'chloe@lumen.example', phone: '+33 1 5555 0176' },
  { name: 'Ethan Brooks', company: 'Brooks Logistics', industry: 'Logistics', email: 'ethan@brookslogistics.example', phone: '+1 213 555 0163' },
  { name: 'Hannah Lee', company: 'Bloom Learning', industry: 'Education', email: 'hannah@bloomlearning.example', phone: '+61 2 5555 0134' },
  { name: 'Omar Haddad', company: 'Desert Rose Travel', industry: 'Travel', email: 'omar@desertrose.example', phone: '+971 4 555 0192' },
  { name: 'Grace Wilson', company: 'Wilson Accounting', industry: 'Finance', email: 'grace@wilsonacc.example', phone: '+1 503 555 0127' },
  { name: 'Lucas Silva', company: 'Rio Coffee Roasters', industry: 'Food & Beverage', email: 'lucas@riocoffee.example', phone: '+55 11 5555 0158' },
  { name: 'Mia Johansson', company: 'Nordic Home', industry: 'Retail', email: 'mia@nordichome.example', phone: '+46 8 555 0181' },
  { name: 'Ryan Patel', company: 'PetPal Clinics', industry: 'Veterinary', email: 'ryan@petpal.example', phone: '+1 737 555 0115' },
];

// [clientIndex, title, value, stage, ownerIndex, closedDaysAgo?]
const dealRows: [number, string, number, DealStage, number, number?][] = [
  [0, 'Patient booking web app', 18000, 'WON', 0, 150],
  [0, 'Booking app - Android & iOS', 14000, 'NEGOTIATION', 1],
  [1, 'Property listings website', 9500, 'WON', 2, 120],
  [1, 'Agent CRM integration', 6000, 'PROPOSAL', 2],
  [2, 'Shopify storefront redesign', 12000, 'WON', 1, 95],
  [2, 'Subscription box mobile app', 22000, 'QUALIFIED', 1],
  [3, 'Class booking & membership app', 16500, 'WON', 0, 70],
  [3, 'Trainer dashboard', 7000, 'LEAD', 3],
  [4, 'Client intake portal', 11000, 'LOST', 2, 85],
  [4, 'Document automation MVP', 15000, 'PROPOSAL', 0],
  [5, 'Online ordering system', 13500, 'WON', 3, 45],
  [5, 'Loyalty app', 9000, 'LEAD', 3],
  [6, 'Portfolio site + CMS', 5500, 'WON', 2, 30],
  [7, 'Fleet tracking dashboard', 28000, 'NEGOTIATION', 0],
  [7, 'Driver mobile app', 19000, 'QUALIFIED', 1],
  [8, 'Learning platform MVP', 24000, 'WON', 1, 20],
  [8, 'Parent progress app', 12500, 'PROPOSAL', 1],
  [9, 'Trip planner web app', 17000, 'LOST', 3, 55],
  [9, 'Booking engine integration', 8500, 'LEAD', 0],
  [10, 'Client document portal', 10500, 'WON', 2, 8],
  [11, 'Wholesale ordering portal', 9800, 'QUALIFIED', 3],
  [11, 'Coffee subscription app', 14500, 'LEAD', 1],
  [12, 'Inventory dashboard', 11500, 'LOST', 0, 12],
  [12, 'AR furniture preview app', 26000, 'LEAD', 0],
  [13, 'Appointment reminders system', 7500, 'WON', 3, 3],
  [13, 'Multi-clinic admin panel', 18500, 'NEGOTIATION', 2],
];

// [title, status, priority, dueInDays, assigneeIndex, clientIndex?]
const taskRows: [string, TaskStatus, TaskPriority, number | null, number, number?][] = [
  ['Send revised quote for booking app', 'TODO', 'HIGH', 1, 1, 0],
  ['Kick-off call with Brooks Logistics', 'TODO', 'HIGH', 2, 0, 7],
  ['Prepare fleet dashboard wireframes', 'IN_PROGRESS', 'HIGH', 4, 0, 7],
  ['Follow up on document automation proposal', 'TODO', 'MEDIUM', -2, 0, 4],
  ['Share parent app proposal deck', 'IN_PROGRESS', 'MEDIUM', 3, 1, 8],
  ['Discovery call: subscription box app', 'TODO', 'MEDIUM', 5, 1, 2],
  ['Estimate wholesale portal scope', 'TODO', 'MEDIUM', 6, 3, 11],
  ['Collect requirements for loyalty app', 'TODO', 'LOW', 10, 3, 5],
  ['Contract review: multi-clinic panel', 'IN_PROGRESS', 'HIGH', -1, 2, 13],
  ['Send case study to Nordic Home', 'TODO', 'LOW', 7, 0, 12],
  ['Update agent CRM integration estimate', 'TODO', 'MEDIUM', 2, 2, 1],
  ['Monthly report for Bloom Learning', 'DONE', 'MEDIUM', -5, 1, 8],
  ['Hand over portfolio CMS training', 'DONE', 'LOW', -12, 2, 6],
  ['Invoice for ordering system milestone 2', 'DONE', 'HIGH', -20, 3, 5],
  ['Plan Q1 retainer offers', 'TODO', 'LOW', null, 0],
];

// [type, actorIndex, message, daysAgo]
const feed: [ActivityType, number, string, number][] = [
  ['DEAL_STAGE_CHANGED', 3, 'Sofia Rossi moved "Appointment reminders system" from Negotiation to Won', 3],
  ['TASK_CREATED', 0, 'Alex Morgan created task "Kick-off call with Brooks Logistics"', 2.5],
  ['DEAL_STAGE_CHANGED', 0, 'Alex Morgan moved "Fleet tracking dashboard" from Proposal to Negotiation', 2],
  ['CLIENT_CREATED', 2, 'Daniel Okafor added client PetPal Clinics', 1.5],
  ['DEAL_CREATED', 1, 'Priya Shah created deal "Parent progress app" ($12,500)', 1],
  ['TASK_COMPLETED', 1, 'Priya Shah completed "Monthly report for Bloom Learning"', 0.3],
];

async function main() {
  const pool = createPool();
  const db = drizzle(pool, { schema });

  if (process.argv.includes('--if-empty')) {
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, DEMO_EMAIL));
    if (existing) {
      await pool.end();
      console.log('Demo data already present, skipping seed');
      return;
    }
  }

  await db.transaction(async (tx) => {
    // Reset: deleting the demo users' workspaces cascades to all their data.
    const old = await tx
      .select({ ws: users.workspaceId })
      .from(users)
      .where(inArray(users.email, team.map((t) => t.email)));
    if (old.length) {
      await tx.delete(workspaces).where(inArray(workspaces.id, [...new Set(old.map((o) => o.ws))]));
    }

    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
    const [ws] = await tx.insert(workspaces).values({ name: WORKSPACE }).returning();

    const userRecs = await tx
      .insert(users)
      .values(team.map((t, i) => ({ ...t, passwordHash, workspaceId: ws.id, createdAt: daysFromNow(-(200 - i)) })))
      .returning();

    const clientRecs = await tx
      .insert(clients)
      .values(clientRows.map((c, i) => ({ ...c, workspaceId: ws.id, createdAt: daysFromNow(-(180 - i * 10)) })))
      .returning();

    const positions: Partial<Record<DealStage, number>> = {};
    await tx.insert(deals).values(
      dealRows.map(([ci, title, value, stage, oi, closedDaysAgo]) => {
        const position = positions[stage] ?? 0;
        positions[stage] = position + 1;
        return {
          title,
          value,
          stage,
          position,
          clientId: clientRecs[ci].id,
          ownerId: userRecs[oi].id,
          workspaceId: ws.id,
          closedAt: closedDaysAgo !== undefined ? daysFromNow(-closedDaysAgo) : null,
          expectedCloseDate: closedDaysAgo === undefined ? daysFromNow(14 + position * 9) : null,
          createdAt: daysFromNow(-(closedDaysAgo ?? 10) - 20),
        };
      }),
    );

    await tx.insert(tasks).values(
      taskRows.map(([title, status, priority, due, ai, ci]) => ({
        title,
        status,
        priority,
        dueDate: due === null ? null : daysFromNow(due),
        assigneeId: userRecs[ai].id,
        clientId: ci === undefined ? null : clientRecs[ci].id,
        workspaceId: ws.id,
      })),
    );

    await tx.insert(activities).values(
      feed.map(([type, ai, message, daysAgo]) => ({
        type,
        message,
        actorId: userRecs[ai].id,
        workspaceId: ws.id,
        createdAt: daysFromNow(-daysAgo),
      })),
    );
  });

  await pool.end();
  console.log(`Seeded "${WORKSPACE}". Log in with ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
