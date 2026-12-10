'use client';

import { useMutation } from '@apollo/client';
import { FormEvent, useEffect, useState } from 'react';
import { ErrorNote, Field, Modal } from './ui';
import { errorMessage } from '@/lib/apollo';
import { CREATE_CLIENT, UPDATE_CLIENT } from '@/lib/operations';
import type { Client } from '@/lib/types';

const FIELDS = ['name', 'company', 'email', 'phone', 'industry', 'notes'] as const;
type Form = Record<(typeof FIELDS)[number], string>;

export function ClientDialog({
  open,
  onClose,
  client,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  client?: Client | null;
  onSaved?: (c: Client) => void;
}) {
  const blank: Form = { name: '', company: '', email: '', phone: '', industry: '', notes: '' };
  const [form, setForm] = useState<Form>(blank);
  const [error, setError] = useState('');
  const [create, createState] = useMutation<{ createClient: Client }>(CREATE_CLIENT, { refetchQueries: ['Clients', 'Dashboard'] });
  const [update, updateState] = useMutation<{ updateClient: Client }>(UPDATE_CLIENT, { refetchQueries: ['Clients', 'Client'] });

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm(client ? (Object.fromEntries(FIELDS.map((f) => [f, client[f] ?? ''])) as Form) : blank);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, client]);

  const set = (key: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    // Empty optional fields: omitted on create, cleared (null) on edit.
    const input = Object.fromEntries(
      FIELDS.map((f) => [f, form[f].trim() || (client ? null : undefined)]),
    );
    try {
      if (client) {
        const { data } = await update({ variables: { input: { id: client.id, ...input } } });
        if (data) onSaved?.(data.updateClient);
      } else {
        const { data } = await create({ variables: { input } });
        if (data) onSaved?.(data.createClient);
      }
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const busy = createState.loading || updateState.loading;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={client ? 'Edit client' : 'New client'}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button type="submit" form="client-form" disabled={busy} className="btn btn-primary">
            {client ? 'Save client' : 'Add client'}
          </button>
        </>
      }
    >
      <form id="client-form" onSubmit={onSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Contact name">
            <input className="field" required maxLength={120} value={form.name} onChange={set('name')} />
          </Field>
          <Field label="Company">
            <input className="field" maxLength={120} value={form.company} onChange={set('company')} />
          </Field>
          <Field label="Email">
            <input className="field" type="email" value={form.email} onChange={set('email')} />
          </Field>
          <Field label="Phone">
            <input className="field" type="tel" maxLength={40} value={form.phone} onChange={set('phone')} />
          </Field>
        </div>
        <Field label="Industry">
          <input className="field" maxLength={80} placeholder="e.g. Healthcare" value={form.industry} onChange={set('industry')} />
        </Field>
        <Field label="Notes">
          <textarea className="field min-h-24" maxLength={2000} value={form.notes} onChange={set('notes')} />
        </Field>
        <ErrorNote message={error} />
      </form>
    </Modal>
  );
}
