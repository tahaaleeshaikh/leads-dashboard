import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, errorMessage, http, onUnauthorized, qs, setCsrfToken } from './client';

function mockFetch(status: number, body: unknown) {
  const fn = vi.fn(async () => new Response(body === undefined ? '' : JSON.stringify(body), { status }));
  vi.stubGlobal('fetch', fn);
  return fn;
}

beforeEach(() => setCsrfToken(null));
afterEach(() => vi.unstubAllGlobals());

describe('http client', () => {
  it('sends cookies and unwraps { data }', async () => {
    const fetchMock = mockFetch(200, { data: { id: '1' } });
    await expect(http.get('/leads/1')).resolves.toEqual({ id: '1' });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/leads/1');
    expect(init.credentials).toBe('include');
  });

  it('adds the CSRF header to state-changing requests only', async () => {
    setCsrfToken('tok123');
    const fetchMock = mockFetch(200, { data: {} });
    await http.post('/leads', { a: 1 });
    await http.get('/leads');
    const post = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].headers as Record<string, string>;
    const get = (fetchMock.mock.calls[1] as unknown as [string, RequestInit])[1].headers as Record<string, string>;
    expect(post['x-csrf-token']).toBe('tok123');
    expect(get['x-csrf-token']).toBeUndefined();
  });

  it('keeps pagination meta for list endpoints', async () => {
    mockFetch(200, { data: [1, 2], meta: { page: 1, pageSize: 20, total: 2 } });
    await expect(http.page('/leads')).resolves.toEqual({ data: [1, 2], meta: { page: 1, pageSize: 20, total: 2 } });
  });

  it('turns API errors into ApiError with per-field messages', async () => {
    mockFetch(422, { error: { code: 'VALIDATION_ERROR', message: 'Please check the highlighted fields.', details: { fields: { email: 'Enter a valid email address' } } } });
    const err = await http.post('/auth/register', {}).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 422, code: 'VALIDATION_ERROR', fields: { email: 'Enter a valid email address' } });
  });

  it('never exposes raw error text for server failures', async () => {
    mockFetch(500, undefined);
    const err = await http.get('/x').catch((e) => e);
    expect(errorMessage(err)).toBe('Something went wrong on our side. Please try again.');
  });

  it('reports a friendly message when the network is down', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))));
    const err = await http.get('/x').catch((e) => e);
    expect(err).toMatchObject({ status: 0, code: 'NETWORK' });
    expect(errorMessage(err)).toMatch(/Could not reach the server/);
  });

  it('notifies listeners when the session expires, but not for failed logins or /auth/me', async () => {
    const listener = vi.fn();
    const off = onUnauthorized(listener);
    mockFetch(401, { error: { code: 'UNAUTHORIZED', message: 'Please sign in to continue.' } });
    await http.get('/leads').catch(() => undefined);
    expect(listener).toHaveBeenCalledTimes(1);
    await http.post('/auth/login', {}).catch(() => undefined);
    await http.get('/auth/me').catch(() => undefined);
    expect(listener).toHaveBeenCalledTimes(1);
    off();
  });
});

describe('qs', () => {
  it('builds a query string and skips empty values', () => {
    expect(qs({ q: 'smile', page: 2, empty: '', none: undefined, tags: ['a', 'b'], noTags: [] })).toBe('?q=smile&page=2&tags=a%2Cb');
    expect(qs({})).toBe('');
  });
});
