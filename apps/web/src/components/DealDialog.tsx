'use client';

import { useMutation, useQuery } from '@apollo/client';
import { FormEvent, useEffect, useState } from 'react';
import { ErrorNote, Field, Modal } from './ui';
import { errorMessage } from '@/lib/apollo';
import { STAGES, toDateInput } from '@/lib/format';
import { CLIENTS, CREATE_DEAL, DELETE_DEAL, TEAM, UPDATE_DEAL } from '@/lib/operations';
import type { Client, Deal, DealStage, User } from '@/lib/types';

const REFETCH = ['Deals', 'Dashboard', 'Clients'];

/** Create a deal, or edit/delete an existing one when `deal` is passed. */
export function DealDialog({
  open,
  onClose,
  deal,
  defaultClientId,
  defaultStage = 'LEAD',
}: {
  open: boolean;
  onClose: () => void;
  deal?: Deal | null;
  defaultClientId?: string;
  defaultStage?: DealStage;
}) {
  const { data: clientData } = useQuery<{ clients: Client[] }>(CLIENTS, { skip: !open });
  const { data: teamData } = useQuery<{ teamMembers: User[] }>(TEAM, { skip: !open });
  const empty = { title: '', value: '', clientId: defaultClientId ?? '', stage: defaultStage, ownerId: '', expectedCloseDate: '' };
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm(
      deal
        ? {
            title: deal.title,
            value: String(deal.value),
            clientId: deal.client.id,
            stage: deal.stage,
            ownerId: deal.owner?.id ?? '',
            expectedCloseDate: toDateInput(deal.expectedCloseDate),
          }
        : empty,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, deal]);

  const [create, createState] = useMutation(CREATE_DEAL, { refetchQueries: REFETCH });
  const [update, updateState] = useMutation(UPDATE_DEAL, { refetchQueries: REFETCH });
  const [remove, removeState] = useMutation(DELETE_DEAL, { refetchQueries: REFETCH });
  const busy = createState.loading || updateState.loading || removeState.loading;

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    const input = {
      title: form.title.trim(),
      value: Math.round(Number(form.value) || 0),
      clientId: form.clientId,
      stage: form.stage as DealStage,
      ...(form.ownerId ? { ownerId: form.ownerId } : {}),
      ...(form.expectedCloseDate ? { expectedCloseDate: new Date(form.expectedCloseDate).toISOString() } : {}),
    };
    try {
      if (deal) await update({ variables: { input: { id: deal.id, ...input } } });
      else await create({ variables: { input } });
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function onDelete() {
    if (!deal) return;
    try {
      await remove({ variables: { id: deal.id } });
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const clients = clientData?.clients ?? [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={deal ? 'Edit deal' : 'New deal'}
      footer={
        <>
          {deal && (
            <button type="button" onClick={onDelete} disabled={busy} className="btn btn-danger mr-auto">
              Delete deal
            </button>
          )}
          <button type="button" onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button type="submit" form="deal-form" disabled={busy || !form.clientId} className="btn btn-primary">
            {deal ? 'Save deal' : 'Add deal'}
          </button>
        </>
      }
    >
      <form id="deal-form" onSubmit={onSubmit} className="space-y-4">
        <Field label="Deal name">
          <input className="field" required maxLength={160} placeholder="e.g. Booking app for clinics" value={form.title} onChange={set('title')} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Value (USD)">
            <input className="field" type="number" min={0} step={100} required value={form.value} onChange={set('value')} />
          </Field>
          <Field label="Stage">
            <select className="field" value={form.stage} onChange={set('stage')}>
              {STAGES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Client" hint={clients.length === 0 ? 'Add a client first from the Clients page.' : undefined}>
          <select className="field" required value={form.clientId} onChange={set('clientId')}>
            <option value="">Choose a client</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.company ? `${c.company} (${c.name})` : c.name}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Owner">
            <select className="field" value={form.ownerId} onChange={set('ownerId')}>
              <option value="">{deal ? 'Unassigned' : 'Me'}</option>
              {teamData?.teamMembers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Expected close">
            <input className="field" type="date" value={form.expectedCloseDate} onChange={set('expectedCloseDate')} />
          </Field>
        </div>
        <ErrorNote message={error} />
      </form>
    </Modal>
  );
}
