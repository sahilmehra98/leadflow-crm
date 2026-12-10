'use client';

import { useApolloClient, useQuery } from '@apollo/client';
import { useRouter } from 'next/navigation';
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { ME } from './operations';
import { getToken, setToken } from './storage';
import type { User, Workspace } from './types';

interface AuthState {
  user: User | null;
  workspace: Workspace | null;
  loading: boolean;
  isAdmin: boolean;
  signIn: (token: string) => Promise<void>;
  signOut: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useApolloClient();
  const router = useRouter();
  const [hasToken, setHasToken] = useState<boolean | null>(null);

  useEffect(() => setHasToken(Boolean(getToken())), []);

  const { data, loading, refetch } = useQuery<{ me: User; workspace: Workspace }>(ME, {
    skip: !hasToken,
    fetchPolicy: 'network-only',
  });

  const signIn = useCallback(
    async (token: string) => {
      setToken(token);
      await client.resetStore().catch(() => undefined);
      setHasToken(true);
      await refetch().catch(() => undefined);
    },
    [client, refetch],
  );

  const signOut = useCallback(() => {
    setToken(null);
    setHasToken(false);
    client.clearStore();
    router.replace('/login');
  }, [client, router]);

  const user = hasToken ? (data?.me ?? null) : null;
  return (
    <AuthContext.Provider
      value={{
        user,
        workspace: hasToken ? (data?.workspace ?? null) : null,
        loading: hasToken === null || (Boolean(hasToken) && loading && !data),
        isAdmin: user?.role === 'ADMIN',
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
