import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, onUnauthorized } from '@/api/client';
import { AuthProvider, useAuth } from './useAuth';

const USER = { id: 'u1', email: 'a@b.co', name: 'Alice', role: 'owner', csrfToken: 'tok' };

function Probe() {
  const { user, loading, logout } = useAuth();
  if (loading) return <p>loading</p>;
  return (
    <>
      <p data-testid="who">{user ? user.email : 'signed out'}</p>
      <button onClick={() => void logout()}>logout</button>
    </>
  );
}

function setup() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <AuthProvider>
        <Probe />
      </AuthProvider>
    </QueryClientProvider>,
  );
  return qc;
}

function stub(routes: Record<string, () => Response>) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const key = Object.keys(routes).find((k) => String(url).endsWith(k));
      return key ? routes[key]!() : new Response('{}', { status: 404 });
    }),
  );
}

const json = (status: number, body: unknown) => () => new Response(JSON.stringify(body), { status });

afterEach(() => vi.unstubAllGlobals());

describe('AuthProvider', () => {
  it('shows the user when the session is valid and signed out on 401', async () => {
    stub({ '/auth/me': json(200, { data: USER }) });
    setup();
    expect(await screen.findByTestId('who')).toHaveTextContent('a@b.co');
  });

  it('treats 401 from /auth/me as signed out (not an error)', async () => {
    stub({ '/auth/me': json(401, { error: { code: 'UNAUTHORIZED', message: 'x' } }) });
    setup();
    expect(await screen.findByTestId('who')).toHaveTextContent('signed out');
  });

  // Regression: qc.clear() used to leave the observer on a dead query, so the UI stayed signed in.
  it('updates the UI immediately after logout and drops other cached data', async () => {
    stub({ '/auth/me': json(200, { data: USER }), '/auth/logout': json(200, { data: { loggedOut: true } }) });
    const qc = setup();
    qc.setQueryData(['leads', {}], { data: ['secret lead'] });
    await screen.findByText('a@b.co');
    await userEvent.setup().click(screen.getByRole('button', { name: 'logout' }));
    await waitFor(() => expect(screen.getByTestId('who')).toHaveTextContent('signed out'));
    expect(qc.getQueryData(['leads', {}])).toBeUndefined();
  });

  it('signs out when any request reports an expired session', async () => {
    stub({ '/auth/me': json(200, { data: USER }) });
    setup();
    await screen.findByText('a@b.co');
    // simulate http client noticing a 401 on a later request
    const { http } = await import('@/api/client');
    stub({ '/leads': json(401, { error: { code: 'UNAUTHORIZED', message: 'x' } }) });
    const off = onUnauthorized(() => undefined);
    await http.get('/leads').catch((e) => expect(e).toBeInstanceOf(ApiError));
    off();
    await waitFor(() => expect(screen.getByTestId('who')).toHaveTextContent('signed out'));
  });
});
