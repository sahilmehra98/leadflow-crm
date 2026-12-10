import { ApolloClient, ApolloLink, HttpLink, InMemoryCache } from '@apollo/client';
import { setContext } from '@apollo/client/link/context';
import { onError } from '@apollo/client/link/error';
import { getToken, setToken } from './storage';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/graphql';

export function makeClient() {
  const auth = setContext((_, { headers }) => {
    const token = getToken();
    return { headers: { ...headers, ...(token ? { authorization: `Bearer ${token}` } : {}) } };
  });

  // An expired or revoked token sends the user back to the login page.
  const logoutOnAuthError = onError(({ graphQLErrors }) => {
    if (graphQLErrors?.some((e) => e.extensions?.code === 'UNAUTHENTICATED')) {
      setToken(null);
      if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
  });

  return new ApolloClient({
    link: ApolloLink.from([logoutOnAuthError, auth, new HttpLink({ uri: API_URL })]),
    cache: new InMemoryCache(),
    defaultOptions: { watchQuery: { fetchPolicy: 'cache-and-network' } },
  });
}

/** First readable message from an Apollo error. */
export function errorMessage(error: unknown): string {
  if (!error) return '';
  const e = error as { graphQLErrors?: { message: string }[]; networkError?: unknown; message?: string };
  if (e.graphQLErrors?.length) return e.graphQLErrors[0].message;
  if (e.networkError) return 'Cannot reach the server. Check that the API is running.';
  return e.message ?? 'Something went wrong';
}
