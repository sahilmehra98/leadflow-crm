'use client';

import { useQuery } from '@apollo/client';
import Link from 'next/link';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Avatar, ErrorNote, PageHeader, Spinner } from '@/components/ui';
import { errorMessage } from '@/lib/apollo';
import { useAuth } from '@/lib/auth';
import { money, moneyShort, relativeTime, STAGES } from '@/lib/format';
import { DASHBOARD } from '@/lib/operations';
import type { DashboardStats } from '@/lib/types';

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, loading, error } = useQuery<{ dashboard: DashboardStats }>(DASHBOARD);

  if (loading && !data) return <Spinner />;
  if (error && !data) return <ErrorNote message={errorMessage(error)} />;
  const d = data!.dashboard;

  const firstName = user?.name.split(' ')[0];
  const kpis = [
    { label: 'Open pipeline', value: money(d.pipelineValue), detail: `${d.openDeals} open deals` },
    { label: 'Won this month', value: money(d.wonThisMonth), detail: 'Closed since the 1st' },
    { label: 'Win rate', value: `${d.winRate}%`, detail: 'Won vs. lost, all time' },
    {
      label: 'Open tasks',
      value: String(d.openTasks),
      detail: d.overdueTasks ? `${d.overdueTasks} overdue` : 'Nothing overdue',
      alert: d.overdueTasks > 0,
    },
  ];

  return (
    <>
      <PageHeader title={`Good to see you, ${firstName}`} description="Here's where your deals and follow-ups stand today." />

      {/* KPIs: one band split into cells */}
      <section className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-4" aria-label="Key numbers">
        {kpis.map((k) => (
          <div key={k.label} className="bg-surface px-5 py-5">
            <p className="text-sm text-ink-soft">{k.label}</p>
            <p className="mt-1 font-display text-3xl font-semibold tracking-tight tabular-nums">{k.value}</p>
            <p className={`mt-1 text-xs ${k.alert ? 'font-semibold text-danger' : 'text-ink-faint'}`}>{k.detail}</p>
          </div>
        ))}
      </section>

      <PipelineStrip byStage={d.byStage} />

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="panel p-5" aria-labelledby="rev-title">
          <div className="flex items-baseline justify-between">
            <h2 id="rev-title" className="font-display text-lg font-semibold">Revenue won</h2>
            <span className="text-xs text-ink-faint">Last 6 months</span>
          </div>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={d.revenueByMonth.map((m) => ({ ...m, label: monthLabel(m.month) }))} margin={{ left: 0, right: 8 }}>
                <CartesianGrid vertical={false} stroke="var(--color-line)" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--color-ink-faint)', fontSize: 12 }} />
                <YAxis tickFormatter={(v: number) => moneyShort(v)} tickLine={false} axisLine={false} width={56} tick={{ fill: 'var(--color-ink-faint)', fontSize: 12 }} />
                <Tooltip
                  cursor={{ fill: 'var(--color-paper)' }}
                  formatter={(v) => [money(Number(v)), 'Won']}
                  contentStyle={{ borderRadius: 8, border: '1px solid var(--color-line)', fontSize: 13 }}
                />
                <Bar dataKey="won" fill="var(--color-stage-won)" radius={[4, 4, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel p-5" aria-labelledby="act-title">
          <h2 id="act-title" className="font-display text-lg font-semibold">Recent activity</h2>
          {d.recentActivity.length === 0 ? (
            <p className="mt-4 text-sm text-ink-soft">Activity from your team shows up here as they add clients and move deals.</p>
          ) : (
            <ol className="mt-4 space-y-4">
              {d.recentActivity.map((a) => (
                <li key={a.id} className="flex gap-3">
                  <Avatar name={a.actor?.name ?? '?'} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm leading-snug text-ink">{a.message}</p>
                    <p className="mt-0.5 text-xs text-ink-faint">{relativeTime(a.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </>
  );
}

/** Open-pipeline value split by stage: the shape of the funnel in one bar. */
function PipelineStrip({ byStage }: { byStage: DashboardStats['byStage'] }) {
  const open = STAGES.slice(0, 4).map((s) => ({ ...s, ...(byStage.find((b) => b.stage === s.id) ?? { count: 0, value: 0 }) }));
  const total = open.reduce((sum, s) => sum + s.value, 0);

  return (
    <section className="panel mt-6 p-5" aria-labelledby="strip-title">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="strip-title" className="font-display text-lg font-semibold">Where the open pipeline sits</h2>
        <Link href="/pipeline" className="text-sm font-semibold text-primary hover:underline">
          Open board
        </Link>
      </div>
      {total === 0 ? (
        <p className="mt-3 text-sm text-ink-soft">No open deals yet. Add one from the pipeline board.</p>
      ) : (
        <>
          <div className="mt-4 flex h-4 overflow-hidden rounded-full bg-paper" role="img" aria-label={open.map((s) => `${s.label} ${money(s.value)}`).join(', ')}>
            {open.map((s) =>
              s.value ? <span key={s.id} style={{ width: `${(s.value / total) * 100}%`, background: s.color }} className="h-full border-r-2 border-surface last:border-r-0" /> : null,
            )}
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {open.map((s) => (
              <div key={s.id}>
                <dt className="flex items-center gap-2 text-sm text-ink-soft">
                  <span className="size-2.5 rounded-full" style={{ background: s.color }} aria-hidden />
                  {s.label}
                </dt>
                <dd className="mt-1 font-display text-xl font-semibold tabular-nums">{money(s.value)}</dd>
                <dd className="text-xs text-ink-faint">
                  {s.count} {s.count === 1 ? 'deal' : 'deals'}, {Math.round((s.value / total) * 100)}% of value
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </section>
  );
}

function monthLabel(ym: string) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short' });
}
