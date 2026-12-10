'use client';

import { useMutation } from '@apollo/client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { AuthShell } from '@/components/AuthShell';
import { ErrorNote, Field } from '@/components/ui';
import { errorMessage } from '@/lib/apollo';
import { useAuth } from '@/lib/auth';
import { REGISTER } from '@/lib/operations';

export default function RegisterPage() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', workspaceName: '' });
  const [register, { loading }] = useMutation<{ register: { accessToken: string } }>(REGISTER);
  const [error, setError] = useState('');

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const { data } = await register({ variables: { input: form } });
      if (data) {
        await signIn(data.register.accessToken);
        router.replace('/dashboard');
      }
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <AuthShell>
      <h1 className="font-display text-2xl font-semibold tracking-tight">Create your workspace</h1>
      <p className="mt-1 text-sm text-ink-soft">You&apos;ll be its admin and can add your team later.</p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <Field label="Your name">
          <input className="field" required minLength={2} autoComplete="name" value={form.name} onChange={set('name')} />
        </Field>
        <Field label="Work email">
          <input className="field" type="email" required autoComplete="email" value={form.email} onChange={set('email')} />
        </Field>
        <Field label="Password" hint="At least 8 characters">
          <input className="field" type="password" required minLength={8} autoComplete="new-password" value={form.password} onChange={set('password')} />
        </Field>
        <Field label="Agency or team name">
          <input className="field" required minLength={2} placeholder="e.g. Northwind Digital" value={form.workspaceName} onChange={set('workspaceName')} />
        </Field>
        <ErrorNote message={error} />
        <button type="submit" disabled={loading} className="btn btn-primary w-full py-2.5">
          {loading ? 'Creating workspace…' : 'Create workspace'}
        </button>
      </form>

      <p className="mt-6 text-sm text-ink-soft">
        Already have an account?{' '}
        <Link href="/login" className="font-semibold text-primary hover:underline">
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}
