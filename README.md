# Leadflow CRM

A lightweight CRM for small agencies: keep track of clients, move deals through a drag-and-drop pipeline, assign follow-up tasks and manage your team.

Built as a full-stack TypeScript monorepo:

| Layer | Stack |
|---|---|
| Frontend | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, Apollo Client, dnd-kit, Recharts |
| Backend | NestJS 11, GraphQL (code-first, Apollo Server 5), JWT auth, class-validator |
| Database | PostgreSQL with Drizzle ORM and SQL migrations |

**Live demo:** [leadflow-mehchan.vercel.app](https://leadflow-mehchan.vercel.app). Click **Explore the demo workspace** on the login page; no sign-up needed.

## Features

- **Workspaces (multi-tenant):** each sign-up creates an isolated workspace. Every query is scoped to the caller's workspace, and linked records (client, owner, assignee) are checked to belong to it.
- **Roles:** Admins manage the team (add members, change roles, remove people); Members work with clients, deals and tasks. Enforced server-side with a `@Roles()` guard. A workspace always keeps at least one admin.
- **Pipeline board:** six stages from Lead to Won/Lost. Drag-and-drop between and within columns, persisted with contiguous ordering. Keyboard dragging is supported.
- **Dashboard:** open pipeline value, monthly won revenue, win rate, overdue tasks, a value-by-stage strip, a 6-month revenue chart and a team activity feed.
- **Clients:** searchable list with open-deal counts and won value, plus a detail page with the client's deals and tasks.
- **Tasks:** grouped by urgency (overdue, this week, later), one-click completion, filter to "assigned to me".
- **Demo data:** a seeded 4-person agency with 14 clients, 26 deals and 15 tasks. Re-running the seed resets it.

## Project structure

```
apps/
  api/                 NestJS GraphQL API
    src/
      auth/            register, login, demo login, JWT guard, @Roles
      clients/ deals/ tasks/ team/ dashboard/ activity/
      db/              Drizzle schema, migrations runner, seed
    drizzle/           generated SQL migrations
  web/                 Next.js frontend
    src/
      app/             routes: /login, /register, /(app)/dashboard, /pipeline, /clients, /tasks, /team
      components/      dialogs, task row, shared UI
      lib/             Apollo client, auth context, GraphQL operations, formatting
```

## Run it locally

Requirements: Node.js 20+ and Docker (for Postgres), or any local PostgreSQL.

```bash
npm install
docker compose up -d                      # Postgres on localhost:5432

cp apps/api/.env.example apps/api/.env    # then set JWT_SECRET
cp apps/web/.env.example apps/web/.env.local

npm run db:migrate                        # create tables
npm run db:seed                           # demo workspace (demo@leadflow.app / demo1234)

npm run dev:api                           # http://localhost:4000/graphql
npm run dev:web                           # http://localhost:3000 (in a second terminal)
```

The GraphQL schema is generated from the code to `apps/api/schema.gql` when the API starts.

### Changing the database schema

Edit `apps/api/src/db/schema.ts`, then:

```bash
npm run db:generate -w apps/api   # writes a new SQL migration in apps/api/drizzle
npm run db:migrate
```

## Deploy (free tiers)

1. **Database: [Neon](https://neon.tech).** Create a project and copy the connection string (it ends in `?sslmode=require`).
2. **API: [Render](https://render.com).** New > Blueprint, pick this repo (uses `render.yaml`). Set:
   - `DATABASE_URL`: the Neon connection string
   - `CORS_ORIGINS`: your Vercel URL, e.g. `https://leadflow.vercel.app`

   Migrations run automatically on every start (`start:prod`). Free Render services sleep when idle, so the first request after a while takes up to a minute.
3. **Demo data** is loaded automatically the first time the API starts. To reset it later, from your machine:
   ```bash
   DATABASE_URL="<neon url>" npm run db:seed
   ```
4. **Frontend: [Vercel](https://vercel.com).** Import the repo, set **Root Directory** to `apps/web`, and add `NEXT_PUBLIC_API_URL=https://<your-render-service>.onrender.com/graphql`.

To reset the public demo after visitors have changed it, run the command in step 3.

## Notes and possible next steps

- New team members get a one-time temporary password; a production version would send an email invite and force a password change.
- Tokens are kept in `localStorage` for simplicity; httpOnly cookies with refresh tokens would be the next hardening step.
- Ideas: Stripe billing per workspace, email reminders for due tasks, CSV import of clients, file attachments on deals.
