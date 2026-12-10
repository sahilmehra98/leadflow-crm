'use client';

import { useMutation } from '@apollo/client';
import { Check } from 'lucide-react';
import { Avatar } from './ui';
import { daysUntil, shortDate } from '@/lib/format';
import { UPDATE_TASK } from '@/lib/operations';
import type { Task } from '@/lib/types';

const PRIORITY_DOT = { HIGH: 'bg-danger', MEDIUM: 'bg-stage-negotiation', LOW: 'bg-stage-lead' } as const;

/** One task with a completion checkbox; clicking the title opens the editor. */
export function TaskRow({ task, onOpen, hideClient = false }: { task: Task; onOpen: () => void; hideClient?: boolean }) {
  const [update, { loading }] = useMutation(UPDATE_TASK, { refetchQueries: ['Tasks', 'Dashboard'] });
  const done = task.status === 'DONE';
  const due = task.dueDate ? daysUntil(task.dueDate) : null;
  const dueText =
    due === null ? '' : done ? shortDate(task.dueDate) : due < 0 ? `${-due}d overdue` : due === 0 ? 'Due today' : due === 1 ? 'Due tomorrow' : `Due ${shortDate(task.dueDate)}`;

  return (
    <li className="flex items-center gap-3 px-5 py-3">
      <button
        type="button"
        disabled={loading}
        onClick={() => update({ variables: { input: { id: task.id, status: done ? 'TODO' : 'DONE' } } })}
        aria-label={done ? `Mark "${task.title}" as not done` : `Mark "${task.title}" as done`}
        aria-pressed={done}
        className={`flex size-5 shrink-0 items-center justify-center rounded border transition-colors ${
          done ? 'border-primary bg-primary text-white' : 'border-line-strong hover:border-primary'
        }`}
      >
        {done && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
      </button>
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
        <p className={`truncate text-sm ${done ? 'text-ink-faint line-through' : 'font-medium text-ink'}`}>{task.title}</p>
        <p className="mt-0.5 flex items-center gap-2 text-xs text-ink-faint">
          <span className={`size-1.5 rounded-full ${PRIORITY_DOT[task.priority]}`} aria-label={`${task.priority.toLowerCase()} priority`} />
          {!hideClient && task.client && <span className="truncate">{task.client.company ?? task.client.name}</span>}
          {task.status === 'IN_PROGRESS' && <span className="text-stage-qualified">In progress</span>}
        </p>
      </button>
      {dueText && (
        <span className={`shrink-0 text-xs tabular-nums ${!done && due !== null && due < 0 ? 'font-semibold text-danger' : 'text-ink-faint'}`}>{dueText}</span>
      )}
      {task.assignee && <Avatar name={task.assignee.name} size="sm" />}
    </li>
  );
}
