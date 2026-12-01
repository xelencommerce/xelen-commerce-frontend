import { QueryClient } from '@tanstack/react-query';
import { AxiosError, type AxiosAdapter } from 'axios';
import { beforeEach, expect, it, vi } from 'vitest';
import {
  createApiClient,
  installAuthenticationTransport,
} from '@/lib/api/client';
import { installBrowserLock } from '@/test/auth-fixtures';
import { AuthSession } from '../lib/auth-session';
import { authApi } from './auth-api';
const issued = {
  status: 'AUTHENTICATED' as const,
  accessToken: 'old-access',
  tokenType: 'Bearer' as const,
  csrfToken: 'csrf',
  expiresIn: 900,
};
beforeEach(() => {
  localStorage.clear();
  installBrowserLock();
});
it('coalesces simultaneous protected 401 responses and retries each request once with the rotated access token', async () => {
  const refresh = vi
    .fn()
    .mockResolvedValueOnce(issued)
    .mockImplementationOnce(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
      return { ...issued, accessToken: 'new-access' };
    });
  const session = new AuthSession(new QueryClient(), {
    ...authApi,
    csrf: vi.fn().mockResolvedValue({ csrfToken: 'csrf' }),
    refresh,
  });
  await session.restore();
  const client = createApiClient('/api/v1');
  installAuthenticationTransport(client, session);
  const adapter: AxiosAdapter = (config) => {
    if (config.headers.get('Authorization') === 'Bearer old-access')
      return Promise.reject(
        new AxiosError(
          'Expired access',
          'ERR_BAD_RESPONSE',
          config,
          undefined,
          {
            config,
            status: 401,
            statusText: 'Unauthorized',
            headers: {},
            data: {},
          },
        ),
      );
    return Promise.resolve({
      config,
      status: 200,
      statusText: 'OK',
      headers: {},
      data: { ok: true },
    });
  };
  client.defaults.adapter = vi.fn(adapter);
  const responses = await Promise.all([
    client.get('/auth/me', { authRequired: true }),
    client.get('/auth/me', { authRequired: true }),
  ]);
  expect(responses.map((response) => response.status)).toEqual([200, 200]);
  expect(refresh).toHaveBeenCalledTimes(2);
  expect(client.defaults.adapter).toHaveBeenCalledTimes(4);
});
it('does not refresh for credential or OTP rejection', async () => {
  const client = createApiClient('/api/v1');
  const refresh = vi.fn<() => Promise<void>>();
  installAuthenticationTransport(client, {
    getAccessToken: () => undefined,
    getCsrfToken: () => undefined,
    refresh,
    generation: () => 0,
  });
  client.defaults.adapter = (config) =>
    Promise.reject(
      new AxiosError('Rejected', 'ERR_BAD_RESPONSE', config, undefined, {
        config,
        status: 401,
        statusText: 'Unauthorized',
        headers: {},
        data: {},
      }),
    );
  await expect(
    client.post('/auth/login', { password: 'fixture' }),
  ).rejects.toMatchObject({ status: 401 });
  await expect(
    client.post('/auth/mfa/verify', { code: '123456' }),
  ).rejects.toMatchObject({ status: 401 });
  expect(refresh).not.toHaveBeenCalled();
});

it('retries a delayed old-token 401 without starting another refresh', async () => {
  const client = createApiClient('/api/v1');
  let token = 'old-access';
  const refresh = vi.fn(async () => {
    await Promise.resolve();
    token = 'new-access';
  });
  installAuthenticationTransport(client, {
    getAccessToken: () => token,
    getCsrfToken: () => undefined,
    refresh,
    generation: () => 0,
  });
  client.defaults.adapter = async (config) => {
    await Promise.resolve();
    if (!config.authRetried) {
      token = 'new-access';
      throw new AxiosError(
        'Delayed old request',
        'ERR_BAD_RESPONSE',
        config,
        undefined,
        {
          config,
          status: 401,
          statusText: 'Unauthorized',
          headers: {},
          data: {},
        },
      );
    }
    return { config, status: 200, statusText: 'OK', headers: {}, data: {} };
  };
  expect((await client.get('/auth/me', { authRequired: true })).status).toBe(
    200,
  );
  expect(refresh).not.toHaveBeenCalled();
});
it('expires the session after the single allowed protected retry is rejected', async () => {
  const client = createApiClient('/api/v1');
  const expire = vi.fn();
  installAuthenticationTransport(client, {
    getAccessToken: () => 'fixture',
    getCsrfToken: () => undefined,
    refresh: () => Promise.resolve(),
    generation: () => 0,
    expire,
  });
  client.defaults.adapter = (config) =>
    Promise.reject(
      new AxiosError('Revoked', 'ERR_BAD_RESPONSE', config, undefined, {
        config,
        status: 401,
        statusText: 'Unauthorized',
        headers: {},
        data: {},
      }),
    );
  await expect(
    client.get('/auth/me', { authRequired: true }),
  ).rejects.toMatchObject({ status: 401 });
  expect(expire).toHaveBeenCalledOnce();
});
