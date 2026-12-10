'use client';

import { useQuery } from '@apollo/client';
import { Plus, Search } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ClientDialog } from '@/components/ClientDialog';
import { EmptyState, ErrorNote, PageHeader, Spinner } from '@/components/ui';
import { errorMessage } from '@/lib/apollo';
import { money } from '@/lib/format';
import { CLIENTS } from '@/lib/operations';
import type { Client } from '@/lib/types';

export default function ClientsPage() {
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 250);
    return () => clearTimeout(t);
  }, [search]);

  const { data, loading, error } = useQuery<{ clients: Client[] }>(CLIENTS, {
    variables: { search: debounced || undefined },
  });
  const clients = data?.clients ?? [];

  return (
    <>
      <PageHeader
        title="Clients"
        description="Everyone you're working with or talking to."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setDialogOpen(true)}>
            <Plus className="size-4" aria-hidden /> New client
          </button>
        }
      />

      <div className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
        <input
          type="search"
          className="field pl-9"
          placeholder="Search by name, company or email"
          aria-label="Search clients"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <ErrorNote message={error && errorMessage(error)} />

      {loading && !data ? (
        <Spinner />
      ) : clients.length === 0 ? (
        debounced ? (
          <EmptyState title="No matching clients" body={`Nothing matches "${debounced}". Try a company name or email.`} />
        ) : (
          <EmptyState
            title="Add your first client"
            body="Clients hold your contacts, deals and tasks in one place."
            action={
              <button type="button" className="btn btn-primary" onClick={() => setDialogOpen(true)}>
                New client
              </button>
            }
          />
        )
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b border-line text-ink-soft">
              <tr>
                <th className="px-4 py-3 font-medium">Company</th>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium">Industry</th>
                <th className="px-4 py-3 text-right font-medium">Open deals</th>
                <th className="px-4 py-3 text-right font-medium">Won</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {clients.map((c) => (
                <tr key={c.id} className="hover:bg-paper/60">
                  <td className="px-4 py-3">
                    <Link href={`/clients/${c.id}`} className="font-semibold text-ink hover:text-primary hover:underline">
                      {c.company ?? c.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <p>{c.name}</p>
                    {c.email && <p className="text-xs text-ink-faint">{c.email}</p>}
                  </td>
                  <td className="px-4 py-3 text-ink-soft">{c.industry ?? ''}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{c.openDeals}</td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums">{c.wonValue ? money(c.wonValue) : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ClientDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </>
  );
}
