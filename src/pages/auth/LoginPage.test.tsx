import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/hooks/useAuth';
import LoginPage from './LoginPage';

function setup() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function stubApi(handler: (url: string, init?: RequestInit) => Response) {
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => handler(String(url), init)));
}

afterEach(() => vi.unstubAllGlobals());

describe('LoginPage', () => {
  it('keeps submit disabled and shows inline messages until the form is valid', async () => {
    stubApi(() => new Response(JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'x' } }), { status: 401 }));
    const user = userEvent.setup();
    setup();
    const submit = screen.getByRole('button', { name: 'Sign in' });
    expect(submit).toBeDisabled();
    await user.type(screen.getByLabelText('Email'), 'not-an-email');
    await user.tab();
    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Email'));
    await user.type(screen.getByLabelText('Email'), 'a@b.co');
    await user.type(screen.getByLabelText('Password', { selector: 'input' }), 'secret123');
    await waitFor(() => expect(submit).toBeEnabled());
  });

  it('toggles password visibility', async () => {
    stubApi(() => new Response('{}', { status: 401 }));
    const user = userEvent.setup();
    setup();
    const input = screen.getByLabelText('Password', { selector: 'input' });
    expect(input).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(input).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Hide password' })).toBeInTheDocument();
  });

  it('shows the server message when the login is wrong, without leaking details', async () => {
    stubApi((url) =>
      url.endsWith('/auth/login')
        ? new Response(JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'Incorrect email or password.' } }), { status: 401 })
        : new Response(JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'Please sign in' } }), { status: 401 }),
    );
    const user = userEvent.setup();
    setup();
    await user.type(screen.getByLabelText('Email'), 'a@b.co');
    await user.type(screen.getByLabelText('Password', { selector: 'input' }), 'wrongpassword');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password.');
  });
});
