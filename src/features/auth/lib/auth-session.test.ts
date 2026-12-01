import { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api/api-error';
import { authApi } from '../services/auth-api';
import { AuthSession } from './auth-session';
import { installBrowserLock, fixtureUser } from '@/test/auth-fixtures';
const authenticated = {
  status: 'AUTHENTICATED' as const,
  accessToken: 'private-access',
  tokenType: 'Bearer' as const,
  csrfToken: 'private-csrf',
  expiresIn: 900,
};
const challenge = {
  status: 'MFA_ENROLLMENT_REQUIRED' as const,
  challengeToken: 'private-challenge',
  availableMethods: ['TOTP' as const],
  expiresIn: 600,
};
function setup() {
  const queries = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const api = {
    ...authApi,
    csrf: vi.fn().mockResolvedValue({ csrfToken: 'private-csrf' }),
    refresh: vi.fn().mockResolvedValue(authenticated),
    logout: vi.fn().mockResolvedValue({ status: 'SIGNED_OUT' as const }),
    login: vi.fn().mockResolvedValue(challenge),
    verify: vi.fn().mockResolvedValue({
      ...authenticated,
      recoveryCodes: ['one-time-recovery'],
    }),
  };
  return { session: new AuthSession(queries, api), queries, api };
}
beforeEach(() => {
  localStorage.clear();
  document.cookie = 'xelen_csrf=; Max-Age=0; path=/';
  installBrowserLock();
});
describe('authentication session coordination', () => {
  it('single-flights restoration and never persists credentials', async () => {
    const { session, api } = setup();
    await Promise.all([
      session.restore(),
      session.restore(),
      session.refresh(),
    ]);
    expect(api.refresh).toHaveBeenCalledTimes(1);
    expect(session.getAccessToken()).toBe('private-access');
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
    expect(JSON.stringify(session.getSnapshot())).not.toContain(
      'private-access',
    );
  });
  it('clears protected queries and prevents a late refresh from restoring a logged-out session', async () => {
    const { session, api, queries } = setup();
    let resolve!: (value: typeof authenticated) => void;
    api.refresh.mockImplementationOnce(
      () =>
        new Promise((done) => {
          resolve = done;
        }),
    );
    queries.setQueryData(['tenant', 'tenant-a', 'orders'], ['private-order']);
    queries.setQueryData(['auth', 'me', 0], fixtureUser);
    const restoring = session.restore();
    await vi.waitFor(() => expect(api.refresh).toHaveBeenCalledTimes(1));
    const loggingOut = session.logout();
    expect(session.getSnapshot().status).toBe('anonymous');
    resolve(authenticated);
    await Promise.all([restoring, loggingOut]);
    expect(session.getAccessToken()).toBeUndefined();
    expect(session.getSnapshot().status).toBe('anonymous');
    expect(queries.getQueryCache().getAll()).toHaveLength(0);
    expect(api.logout).toHaveBeenCalledTimes(1);
  });
  it('blocks reload restoration after a failed logout and supports explicit revocation retry', async () => {
    const { session, api } = setup();
    await session.restore();
    api.logout.mockRejectedValueOnce(
      new ApiError('Network unavailable', 'network'),
    );
    await expect(session.logout(true)).rejects.toBeInstanceOf(ApiError);
    expect(session.getAccessToken()).toBeUndefined();
    expect(localStorage.getItem('xelen.auth.logout-pending')).toBe('all');
    const second = new AuthSession(new QueryClient(), api);
    api.refresh.mockClear();
    await second.restore();
    expect(api.refresh).not.toHaveBeenCalled();
    await session.retryLogout();
    expect(api.logout).toHaveBeenLastCalledWith(true);
    expect(localStorage.length).toBe(0);
  });
  it('retains only server-authorized tenant choices and removes old tenant data on change', () => {
    const { session, queries } = setup();
    queries.setQueryData(['tenant', 'tenant-a', 'data'], ['sensitive']);
    expect(() => session.selectTenant('tenant-b', fixtureUser)).toThrow();
    session.selectTenant('tenant-a', fixtureUser);
    expect(queries.getQueryCache().getAll()).toHaveLength(0);
  });
  it('requires MFA completion and clears one-time recovery material after acknowledgment', async () => {
    const { session } = setup();
    await session.login({
      email: 'test@example.test',
      password: 'Example1!',
      remember: true,
    });
    expect(session.getAccessToken()).toBeUndefined();
    expect(session.getSnapshot().flow?.status).toBe('MFA_ENROLLMENT_REQUIRED');
    // Complete a backend-authorized enrollment; no code is trusted locally.
    await session.verify('123456');
    expect(session.getSnapshot().hasRecoveryCodes).toBe(true);
    expect(JSON.stringify(session.getSnapshot())).not.toContain(
      'one-time-recovery',
    );
    session.acknowledgeRecoveryCodes();
    expect(session.getRecoveryCodes()).toEqual([]);
  });
  it('fails safely without browser coordination', async () => {
    Object.defineProperty(navigator, 'locks', {
      configurable: true,
      value: undefined,
    });
    const { session } = setup();
    await session.restore();
    expect(session.getSnapshot().status).toBe('error');
    expect(session.getSnapshot().error?.code).toBe('COORDINATION_UNAVAILABLE');
  });
});
