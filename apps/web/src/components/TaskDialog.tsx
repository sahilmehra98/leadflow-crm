'use client';

import { useMutation, useQuery } from '@apollo/client';
import { FormEvent, useEffect, useState } from 'react';
import { ErrorNote, Field, Modal } from './ui';
import { errorMessage } from '@/lib/apollo';
import { PRIORITY_LABEL, STATUS_LABEL, toDateInput } from '@/lib/format';
import { CLIENTS, CREATE_TASK, DELETE_TASK, TEAM, UPDATE_TASK } from '@/lib/operations';
import type { Client, Task, TaskPriority, TaskStatus, User } from '@/lib/types';

const REFETCH = ['Tasks', 'Dashboard'];

export function TaskDialog({
  open,
  onClose,
  task,
  defaultClientId,
}: {
  open: boolean;
  onClose: () => void;
  task?: Task | null;
  defaultClientId?: string;
}) {
  const { data: clientData } = useQuery<{ clients: Client[] }>(CLIENTS, { skip: !open });
  const { data: teamData } = useQuery<{ teamMembers: User[] }>(TEAM, { skip: !open });
  const empty = { title: '', description: '', status: 'TODO', priority: 'MEDIUM', dueDate: '', assigneeId: '', clientId: defaultClientId ?? '' };
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm(
      task
        ? {
            title: task.title,
            description: task.description ?? '',
            status: task.status,
            priority: task.priority,
            dueDate: toDateInput(task.dueDate),
            assigneeId: task.assignee?.id ?? '',
            clientId: task.client?.id ?? '',
          }
        : empty,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, task]);

  const [create, c] = useMutation(CREATE_TASK, { refetchQueries: REFETCH });
  const [update, u] = useMutation(UPDATE_TASK, { refetchQueries: REFETCH });
  const [remove, r] = useMutation(DELETE_TASK, { refetchQueries: REFETCH });
  const busy = c.loading || u.loading || r.loading;

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    const input = {
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      status: form.status as TaskStatus,
      priority: form.priority as TaskPriority,
      dueDate: form.dueDate ? new Date(`${form.dueDate}T12:00:00`).toISOString() : undefined,
      assigneeId: form.assigneeId || undefined,
      clientId: form.clientId || undefined,
    };
    try {
      if (task) await update({ variables: { input: { id: task.id, ...input } } });
      else await create({ variables: { input } });
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function onDelete() {
    if (!task) return;
    try {
      await remove({ variables: { id: task.id } });
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={task ? 'Edit task' : 'New task'}
      footer={
        <>
          {task && (
            <button type="button" onClick={onDelete} disabled={busy} className="btn btn-danger mr-auto">
              Delete task
            </button>
          )}
          <button type="button" onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button type="submit" form="task-form" disabled={busy} className="btn btn-primary">
            {task ? 'Save task' : 'Add task'}
          </button>
        </>
      }
    >
      <form id="task-form" onSubmit={onSubmit} className="space-y-4">
        <Field label="Task">
          <input className="field" required maxLength={200} placeholder="e.g. Send proposal to Brightside Dental" value={form.title} onChange={set('title')} />
        </Field>
        <Field label="Details">
          <textarea className="field min-h-20" maxLength={2000} value={form.description} onChange={set('description')} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Status">
            <select className="field" value={form.status} onChange={set('status')}>
              {Object.entries(STATUS_LABEL).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </Field>
          <Field label="Priority">
            <select className="field" value={form.priority} onChange={set('priority')}>
              {Object.entries(PRIORITY_LABEL).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </Field>
          <Field label="Due">
            <input className="field" type="date" value={form.dueDate} onChange={set('dueDate')} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Assigned to">
            <select className="field" value={form.assigneeId} onChange={set('assigneeId')}>
              <option value="">Nobody yet</option>
              {teamData?.teamMembers.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Client">
            <select className="field" value={form.clientId} onChange={set('clientId')}>
              <option value="">No client</option>
              {clientData?.clients.map((cl) => (
                <option key={cl.id} value={cl.id}>{cl.company ?? cl.name}</option>
              ))}
            </select>
          </Field>
        </div>
        <ErrorNote message={error} />
      </form>
    </Modal>
  );
}
