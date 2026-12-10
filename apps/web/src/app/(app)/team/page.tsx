'use client';

import { useMutation, useQuery } from '@apollo/client';
import { Copy, UserPlus } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { Avatar, ErrorNote, Field, Modal, PageHeader, Spinner } from '@/components/ui';
import { errorMessage } from '@/lib/apollo';
import { useAuth } from '@/lib/auth';
import { ADD_MEMBER, CHANGE_ROLE, REMOVE_MEMBER, TEAM } from '@/lib/operations';
import type { Role, User } from '@/lib/types';

export default function TeamPage() {
  const { user: me, isAdmin } = useAuth();
  const { data, loading, error } = useQuery<{ teamMembers: User[] }>(TEAM);
  const [changeRole] = useMutation(CHANGE_ROLE, { refetchQueries: ['Team'] });
  const [removeMember] = useMutation(REMOVE_MEMBER, { refetchQueries: ['Team'] });
  const [actionError, setActionError] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [toRemove, setToRemove] = useState<User | null>(null);

  async function run(fn: () => Promise<unknown>) {
    setActionError('');
    try {
      await fn();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  }

  return (
    <>
      <PageHeader
        title="Team"
        description={isAdmin ? 'Add people to your workspace and choose what they can manage.' : 'People in your workspace.'}
        actions={
          isAdmin && (
            <button type="button" className="btn btn-primary" onClick={() => setAddOpen(true)}>
              <UserPlus className="size-4" aria-hidden /> Add member
            </button>
          )
        }
      />
      <ErrorNote message={actionError || (error && errorMessage(error))} />

      {loading && !data ? (
        <Spinner />
      ) : (
        <div className="panel mt-4 overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="border-b border-line text-ink-soft">
              <tr>
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Role</th>
                {isAdmin && <th className="px-5 py-3 text-right font-medium"><span className="sr-only">Actions</span></th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data?.teamMembers.map((m) => (
                <tr key={m.id}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={m.name} />
                      <div>
                        <p className="font-medium">
                          {m.name} {m.id === me?.id && <span className="text-ink-faint">(you)</span>}
                        </p>
                        <p className="text-xs text-ink-faint">{m.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    {isAdmin && m.id !== me?.id ? (
                      <select
                        className="field w-auto py-1.5"
                        aria-label={`Role for ${m.name}`}
                        value={m.role}
                        onChange={(e) => run(() => changeRole({ variables: { input: { userId: m.id, role: e.target.value as Role } } }))}
                      >
                        <option value="ADMIN">Admin</option>
                        <option value="MEMBER">Member</option>
                      </select>
                    ) : (
                      <span className="text-ink-soft">{m.role === 'ADMIN' ? 'Admin' : 'Member'}</span>
                    )}
                  </td>
                  {isAdmin && (
                    <td className="px-5 py-3 text-right">
                      {m.id !== me?.id && (
                        <button type="button" className="btn btn-danger py-1.5" onClick={() => setToRemove(m)}>
                          Remove
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <section className="mt-6 max-w-2xl text-sm text-ink-soft">
        <p>
          <strong className="text-ink">Admins</strong> can add and remove people and change roles.{' '}
          <strong className="text-ink">Members</strong> can work with clients, deals and tasks.
        </p>
      </section>

      <AddMemberDialog open={addOpen} onClose={() => setAddOpen(false)} />
      <Modal
        open={Boolean(toRemove)}
        onClose={() => setToRemove(null)}
        title={`Remove ${toRemove?.name ?? ''}?`}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setToRemove(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary bg-danger hover:bg-danger/90"
              onClick={() => {
                const target = toRemove;
                setToRemove(null);
                if (target) run(() => removeMember({ variables: { userId: target.id } }));
              }}
            >
              Remove member
            </button>
          </>
        }
      >
        <p className="text-sm text-ink-soft">
          They lose access to this workspace right away. Their deals and tasks stay, but become unassigned.
        </p>
      </Modal>
    </>
  );
}

function AddMemberDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [form, setForm] = useState({ name: '', email: '', role: 'MEMBER' as Role });
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ email: string; password: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [add, { loading }] = useMutation<{ addTeamMember: { temporaryPassword: string; user: User } }>(ADD_MEMBER, {
    refetchQueries: ['Team'],
  });

  function close() {
    setForm({ name: '', email: '', role: 'MEMBER' });
    setResult(null);
    setError('');
    setCopied(false);
    onClose();
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const { data } = await add({ variables: { input: form } });
      if (data) setResult({ email: data.addTeamMember.user.email, password: data.addTeamMember.temporaryPassword });
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function copy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(`Email: ${result.email}\nTemporary password: ${result.password}`);
      setCopied(true);
    } catch {
      /* clipboard blocked; the details stay visible to copy by hand */
    }
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title={result ? 'Member added' : 'Add a team member'}
      footer={
        result ? (
          <button type="button" className="btn btn-primary" onClick={close}>
            Done
          </button>
        ) : (
          <>
            <button type="button" className="btn btn-secondary" onClick={close}>
              Cancel
            </button>
            <button type="submit" form="member-form" disabled={loading} className="btn btn-primary">
              Add member
            </button>
          </>
        )
      }
    >
      {result ? (
        <>
          <p className="text-sm text-ink-soft">Share these sign-in details with them. The password is shown only once.</p>
          <div className="rounded-md border border-line bg-paper p-4 text-sm">
            <p>
              <span className="text-ink-soft">Email:</span> {result.email}
            </p>
            <p className="mt-1">
              <span className="text-ink-soft">Temporary password:</span> <strong className="tracking-wide">{result.password}</strong>
            </p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={copy}>
            <Copy className="size-4" aria-hidden /> {copied ? 'Copied' : 'Copy details'}
          </button>
        </>
      ) : (
        <form id="member-form" onSubmit={onSubmit} className="space-y-4">
          <Field label="Name">
            <input className="field" required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Email">
            <input className="field" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label="Role">
            <select className="field" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
              <option value="MEMBER">Member: works with clients, deals and tasks</option>
              <option value="ADMIN">Admin: also manages the team</option>
            </select>
          </Field>
          <ErrorNote message={error} />
        </form>
      )}
    </Modal>
  );
}
