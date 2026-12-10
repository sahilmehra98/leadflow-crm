'use client';

import { useMutation, useQuery } from '@apollo/client';
import { ArrowLeft, Mail, Pencil, Phone, Plus } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { ClientDialog } from '@/components/ClientDialog';
import { DealDialog } from '@/components/DealDialog';
import { TaskDialog } from '@/components/TaskDialog';
import { TaskRow } from '@/components/TaskRow';
import { ErrorNote, Modal, Spinner, StageBadge } from '@/components/ui';
import { errorMessage } from '@/lib/apollo';
import { money, shortDate } from '@/lib/format';
import { CLIENT, DEALS, DELETE_CLIENT, TASKS } from '@/lib/operations';
import type { Client, Deal, Task } from '@/lib/types';

export default function ClientPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const client = useQuery<{ client: Client }>(CLIENT, { variables: { id } });
  const deals = useQuery<{ deals: Deal[] }>(DEALS, { variables: { clientId: id } });
  const tasks = useQuery<{ tasks: Task[] }>(TASKS, { variables: { filter: { clientId: id } } });
  const [removeClient, removeState] = useMutation(DELETE_CLIENT, { refetchQueries: ['Clients', 'Dashboard'] });

  const [editOpen, setEditOpen] = useState(false);
  const [dealDialog, setDealDialog] = useState<{ open: boolean; deal?: Deal | null }>({ open: false });
  const [taskDialog, setTaskDialog] = useState<{ open: boolean; task?: Task | null }>({ open: false });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  if (client.loading && !client.data) return <Spinner />;
  if (client.error) return <ErrorNote message={errorMessage(client.error)} />;
  const c = client.data!.client;

  async function onDelete() {
    try {
      await removeClient({ variables: { id } });
      router.replace('/clients');
    } catch (err) {
      setDeleteError(errorMessage(err));
    }
  }

  return (
    <>
      <Link href="/clients" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> All clients
      </Link>

      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">{c.company ?? c.name}</h1>
          <p className="mt-1 text-sm text-ink-soft">
            {c.company ? c.name : null}
            {c.company && c.industry ? ', ' : null}
            {c.industry}
          </p>
          <div className="mt-3 flex flex-wrap gap-4 text-sm">
            {c.email && (
              <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1.5 text-primary hover:underline">
                <Mail className="size-4" aria-hidden /> {c.email}
              </a>
            )}
            {c.phone && (
              <a href={`tel:${c.phone}`} className="inline-flex items-center gap-1.5 text-primary hover:underline">
                <Phone className="size-4" aria-hidden /> {c.phone}
              </a>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn btn-secondary" onClick={() => setEditOpen(true)}>
            <Pencil className="size-4" aria-hidden /> Edit
          </button>
          <button type="button" className="btn btn-danger" onClick={() => setConfirmDelete(true)}>
            Delete
          </button>
        </div>
      </header>

      {c.notes && (
        <section className="panel mb-6 p-5">
          <h2 className="font-display font-semibold">Notes</h2>
          <p className="mt-2 text-sm whitespace-pre-line text-ink-soft">{c.notes}</p>
        </section>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="panel" aria-labelledby="deals-title">
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <h2 id="deals-title" className="font-display font-semibold">Deals</h2>
            <button type="button" className="btn btn-ghost text-xs" onClick={() => setDealDialog({ open: true })}>
              <Plus className="size-3.5" aria-hidden /> Add deal
            </button>
          </div>
          {deals.data?.deals.length ? (
            <ul className="divide-y divide-line">
              {deals.data.deals.map((d) => (
                <li key={d.id}>
                  <button type="button" onClick={() => setDealDialog({ open: true, deal: d })} className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left hover:bg-paper/60">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{d.title}</p>
                      <p className="mt-1 text-xs text-ink-faint">
                        {d.closedAt ? `Closed ${shortDate(d.closedAt)}` : d.expectedCloseDate ? `Expected ${shortDate(d.expectedCloseDate)}` : 'No close date'}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <StageBadge stage={d.stage} />
                      <span className="w-20 text-right font-display font-semibold tabular-nums">{money(d.value)}</span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-8 text-sm text-ink-soft">No deals with this client yet.</p>
          )}
        </section>

        <section className="panel" aria-labelledby="tasks-title">
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <h2 id="tasks-title" className="font-display font-semibold">Tasks</h2>
            <button type="button" className="btn btn-ghost text-xs" onClick={() => setTaskDialog({ open: true })}>
              <Plus className="size-3.5" aria-hidden /> Add task
            </button>
          </div>
          {tasks.data?.tasks.length ? (
            <ul className="divide-y divide-line">
              {tasks.data.tasks.map((t) => (
                <TaskRow key={t.id} task={t} onOpen={() => setTaskDialog({ open: true, task: t })} hideClient />
              ))}
            </ul>
          ) : (
            <p className="px-5 py-8 text-sm text-ink-soft">No tasks for this client.</p>
          )}
        </section>
      </div>

      <ClientDialog open={editOpen} client={c} onClose={() => setEditOpen(false)} />
      <DealDialog open={dealDialog.open} deal={dealDialog.deal} defaultClientId={c.id} onClose={() => setDealDialog({ open: false })} />
      <TaskDialog open={taskDialog.open} task={taskDialog.task} defaultClientId={c.id} onClose={() => setTaskDialog({ open: false })} />
      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Delete this client?"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setConfirmDelete(false)}>
              Keep client
            </button>
            <button type="button" className="btn btn-primary bg-danger hover:bg-danger/90" disabled={removeState.loading} onClick={onDelete}>
              Delete client
            </button>
          </>
        }
      >
        <p className="text-sm text-ink-soft">
          {c.company ?? c.name} and all of its deals will be deleted. Linked tasks are kept but unlinked. This can&apos;t be undone.
        </p>
        <ErrorNote message={deleteError} />
      </Modal>
    </>
  );
}
