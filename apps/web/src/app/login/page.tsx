'use client';

import { useMutation } from '@apollo/client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { AuthShell } from '@/components/AuthShell';
import { ErrorNote, Field } from '@/components/ui';
import { errorMessage } from '@/lib/apollo';
import { useAuth } from '@/lib/auth';
import { DEMO_LOGIN, LOGIN } from '@/lib/operations';

type AuthResult = { accessToken: string };

export default function LoginPage() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [login, loginState] = useMutation<{ login: AuthResult }>(LOGIN);
  const [demoLogin, demoState] = useMutation<{ demoLogin: AuthResult }>(DEMO_LOGIN);
  const [error, setError] = useState('');

  async function finish(token?: string) {
    if (!token) return;
    await signIn(token);
    router.replace('/dashboard');
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const { data } = await login({ variables: { input: { email, password } } });
      await finish(data?.login.accessToken);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function onDemo() {
    setError('');
    try {
      const { data } = await demoLogin();
      await finish(data?.demoLogin.accessToken);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const busy = loginState.loading || demoState.loading;

  return (
    <AuthShell>
      <h1 className="font-display text-2xl font-semibold tracking-tight">Log in to your workspace</h1>

      <button type="button" onClick={onDemo} disabled={busy} className="btn btn-secondary mt-6 w-full py-2.5">
        {demoState.loading ? 'Opening demo…' : 'Explore the demo workspace'}
      </button>
      <p className="mt-2 text-center text-xs text-ink-faint">
        No sign-up needed. Sample data for a 4-person agency.
      </p>

      <div className="my-6 flex items-center gap-3 text-xs text-ink-faint">
        <span className="h-px flex-1 bg-line" /> or use your account <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Email">
          <input className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password">
          <input className="field" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <ErrorNote message={error} />
        <button type="submit" disabled={busy} className="btn btn-primary w-full py-2.5">
          {loginState.loading ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <p className="mt-6 text-sm text-ink-soft">
        New to Leadflow?{' '}
        <Link href="/register" className="font-semibold text-primary hover:underline">
          Create a workspace
        </Link>
      </p>
    </AuthShell>
  );
}
