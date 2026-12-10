'use client';

import { useQuery } from '@apollo/client';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { TaskDialog } from '@/components/TaskDialog';
import { TaskRow } from '@/components/TaskRow';
import { EmptyState, ErrorNote, PageHeader, Spinner } from '@/components/ui';
import { errorMessage } from '@/lib/apollo';
import { daysUntil } from '@/lib/format';
import { TASKS } from '@/lib/operations';
import type { Task } from '@/lib/types';

type View = 'all' | 'mine';

export default function TasksPage() {
  const [view, setView] = useState<View>('all');
  const [showDone, setShowDone] = useState(false);
  const [dialog, setDialog] = useState<{ open: boolean; task?: Task | null }>({ open: false });
  const { data, loading, error } = useQuery<{ tasks: Task[] }>(TASKS, {
    variables: { filter: view === 'mine' ? { mine: true } : {} },
  });

  const tasks = data?.tasks ?? [];
  const open = tasks.filter((t) => t.status !== 'DONE');
  const done = tasks.filter((t) => t.status === 'DONE');

  // Group open tasks by urgency, which is how people scan a to-do list.
  const groups: { title: string; items: Task[] }[] = [
    { title: 'Overdue', items: open.filter((t) => t.dueDate && daysUntil(t.dueDate) < 0) },
    { title: 'Due this week', items: open.filter((t) => t.dueDate && daysUntil(t.dueDate) >= 0 && daysUntil(t.dueDate) <= 7) },
    { title: 'Later', items: open.filter((t) => !t.dueDate || daysUntil(t.dueDate) > 7) },
  ].filter((g) => g.items.length);

  return (
    <>
      <PageHeader
        title="Tasks"
        description="Follow-ups and to-dos across all clients."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setDialog({ open: true })}>
            <Plus className="size-4" aria-hidden /> New task
          </button>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-4">
        <div role="tablist" aria-label="Whose tasks" className="inline-flex rounded-md border border-line-strong bg-surface p-0.5">
          {(['all', 'mine'] as View[]).map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={view === v}
              onClick={() => setView(v)}
              className={`rounded px-3 py-1.5 text-sm font-medium ${view === v ? 'bg-ink text-white' : 'text-ink-soft hover:text-ink'}`}
            >
              {v === 'all' ? 'Everyone' : 'Assigned to me'}
            </button>
          ))}
        </div>
        <label className="inline-flex items-center gap-2 text-sm text-ink-soft">
          <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} className="size-4 accent-[var(--color-primary)]" />
          Show completed ({done.length})
        </label>
      </div>

      <ErrorNote message={error && errorMessage(error)} />

      {loading && !data ? (
        <Spinner />
      ) : open.length === 0 && !showDone ? (
        <EmptyState
          title="You're all caught up"
          body={view === 'mine' ? 'Nothing is assigned to you right now.' : 'Add a task to track your next follow-up.'}
          action={
            <button type="button" className="btn btn-primary" onClick={() => setDialog({ open: true })}>
              New task
            </button>
          }
        />
      ) : (
        <div className="space-y-6">
          {groups.map((g) => (
            <section key={g.title} className="panel" aria-labelledby={`g-${g.title}`}>
              <h2 id={`g-${g.title}`} className={`border-b border-line px-5 py-3 font-display font-semibold ${g.title === 'Overdue' ? 'text-danger' : ''}`}>
                {g.title} <span className="font-sans text-sm font-normal text-ink-faint">({g.items.length})</span>
              </h2>
              <ul className="divide-y divide-line">
                {g.items.map((t) => (
                  <TaskRow key={t.id} task={t} onOpen={() => setDialog({ open: true, task: t })} />
                ))}
              </ul>
            </section>
          ))}
          {showDone && done.length > 0 && (
            <section className="panel" aria-labelledby="g-done">
              <h2 id="g-done" className="border-b border-line px-5 py-3 font-display font-semibold text-ink-soft">
                Completed
              </h2>
              <ul className="divide-y divide-line">
                {done.map((t) => (
                  <TaskRow key={t.id} task={t} onOpen={() => setDialog({ open: true, task: t })} />
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      <TaskDialog open={dialog.open} task={dialog.task} onClose={() => setDialog({ open: false })} />
    </>
  );
}
