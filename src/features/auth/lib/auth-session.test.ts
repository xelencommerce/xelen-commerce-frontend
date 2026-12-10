import { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api/api-error';
import { authApi } from '../services/auth-api';
import { AuthSession } from './auth-session';
import { installBrowserLock, fixtureUser } from '@/test/auth-fixtures';
import { fixtureRegistrationId } from '@/test/auth-fixtures';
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
    acceptAdminSetup: vi.fn().mockResolvedValue(challenge),
    setup: vi.fn().mockResolvedValue({
      status: 'ENROLLMENT_PENDING' as const,
      otpauthUri: 'otpauth://totp/fixture?secret=JBSWY3DPEHPK3PXP',
      qrCodeDataUrl: 'data:image/png;base64,fixture',
      expiresIn: 590,
    }),
    register: vi.fn().mockResolvedValue({
      status: 'REQUEST_ACCEPTED',
      message: 'Accepted',
      resendAfter: 45,
      registrationFlowId: fixtureRegistrationId,
      expiresIn: 3600,
    }),
    claimRegistration: vi.fn().mockResolvedValue(challenge),
    verify: vi.fn().mockResolvedValue({
      ...authenticated,
      recoveryCodes: ['one-time-recovery'],
    }),
  };
  return { session: new AuthSession(queries, api), queries, api };
}
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  document.cookie = 'xelen_csrf=; Max-Age=0; path=/';
  installBrowserLock();
});
describe('authentication session coordination', () => {
  it('refuses administrator setup in an authenticated browser and discards late accepted challenges after logout', async () => {
    const { session, api } = setup();
    await session.restore();
    await expect(
      session.acceptAdminSetup('setup-capability', {
        password: 'private-password',
      }),
    ).rejects.toMatchObject({ code: 'SESSION_EXISTS' });
    expect(api.acceptAdminSetup).not.toHaveBeenCalled();
    await session.logout();
    let resolve!: (value: typeof challenge) => void;
    api.acceptAdminSetup.mockImplementationOnce(
      () =>
        new Promise((done) => {
          resolve = done;
        }),
    );
    const acceptance = session.acceptAdminSetup('setup-capability', {
      password: 'private-password',
    });
    await vi.waitFor(() =>
      expect(api.acceptAdminSetup).toHaveBeenCalledTimes(1),
    );
    const logout = session.logout();
    resolve(challenge);
    await expect(acceptance).rejects.toMatchObject({ code: 'SESSION_EXISTS' });
    await logout;
    expect(session.getSnapshot().flow).toBeUndefined();
    expect(session.getAccessToken()).toBeUndefined();
    expect(JSON.stringify(session.getSnapshot())).not.toContain(
      'private-password',
    );
  });
  it('does not accept a different administrator invitation while server revocation is pending', async () => {
    const { session, api } = setup();
    await session.restore();
    api.logout.mockRejectedValueOnce(new ApiError('Unavailable', 'network'));
    await expect(session.logout()).rejects.toThrow();
    expect(session.getSnapshot().logoutPending).toBe(true);
    await expect(
      session.acceptAdminSetup('setup-capability', {
        password: 'private-password',
      }),
    ).rejects.toMatchObject({ code: 'SIGN_OUT_REQUIRED' });
    expect(api.acceptAdminSetup).not.toHaveBeenCalled();
  });
  it('does not attach a superseded enrollment QR to a newer setup challenge', async () => {
    const { session, api } = setup();
    api.refresh.mockRejectedValue(new ApiError('Anonymous', 'http', 401));
    await session.restore();
    await session.acceptAdminSetup('first-capability', {
      password: 'private-password',
    });
    let resolve!: (value: Awaited<ReturnType<typeof api.setup>>) => void;
    api.setup.mockImplementationOnce(
      () =>
        new Promise((done) => {
          resolve = done;
        }),
    );
    const first = session.setupEnrollment();
    await session.acceptAdminSetup('second-capability', {
      password: 'another-password',
    });
    const second = session.setupEnrollment();
    await second;
    const current = session.getEnrollment();
    resolve({
      status: 'ENROLLMENT_PENDING',
      otpauthUri: 'otpauth://totp/old',
      qrCodeDataUrl: 'data:image/png;base64,old',
      expiresIn: 500,
    });
    await first;
    expect(session.getEnrollment()).toEqual(current);
    expect(session.getEnrollment()?.otpauthUri).not.toBe('otpauth://totp/old');
  });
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
    const { session, api } = setup();
    api.refresh.mockRejectedValueOnce(new ApiError('No session', 'http', 401));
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
  it('restores only the non-secret registration selector after an anonymous page reload', async () => {
    const { session, api } = setup();
    api.refresh.mockRejectedValueOnce(new ApiError('No session', 'http', 401));
    await session.startRegistration({
      email: 'merchant@example.test',
      password: 'Private1!',
      confirmPassword: 'Private1!',
    });
    expect(sessionStorage.length).toBe(1);
    expect(sessionStorage.getItem('xelen.auth.registration-flow')).toBe(
      fixtureRegistrationId,
    );
    expect(JSON.stringify(sessionStorage)).not.toMatch(
      /Private1|private-challenge|private-access/,
    );
    api.refresh.mockRejectedValue(new ApiError('No session', 'http', 401));
    const refreshed = new AuthSession(new QueryClient(), api);
    await refreshed.restore();
    expect(refreshed.getSnapshot().status).toBe('anonymous');
    expect(refreshed.getSnapshot().registrationId).toBe(fixtureRegistrationId);
    expect(refreshed.getAccessToken()).toBeUndefined();
    expect(refreshed.getSnapshot().flow).toBeUndefined();
    await Promise.all([
      refreshed.claimRegistration(fixtureRegistrationId),
      refreshed.claimRegistration(fixtureRegistrationId),
    ]);
    expect(api.claimRegistration).toHaveBeenCalledTimes(1);
    expect(sessionStorage.length).toBe(0);
    expect(refreshed.getSnapshot().flow?.status).toBe(
      'MFA_ENROLLMENT_REQUIRED',
    );
    expect(JSON.stringify(refreshed.getSnapshot())).not.toContain(
      'private-challenge',
    );
    expect(refreshed.getAccessToken()).toBeUndefined();
  });
  it('discards continuation proof after a lost claim response, requiring a new login', async () => {
    const { session, api } = setup();
    api.refresh.mockRejectedValueOnce(new ApiError('No session', 'http', 401));
    await session.startRegistration({
      email: 'merchant@example.test',
      password: 'Private1!',
      confirmPassword: 'Private1!',
    });
    api.claimRegistration.mockRejectedValueOnce(
      new ApiError('Connection lost', 'network'),
    );
    await expect(
      session.claimRegistration(fixtureRegistrationId),
    ).rejects.toBeInstanceOf(ApiError);
    expect(session.getSnapshot().registrationId).toBeUndefined();
    expect(session.getSnapshot().flow).toBeUndefined();
    expect(sessionStorage.length).toBe(0);
    await expect(
      session.claimRegistration(fixtureRegistrationId),
    ).rejects.toBeInstanceOf(ApiError);
    expect(api.claimRegistration).toHaveBeenCalledTimes(1);
  });
});
