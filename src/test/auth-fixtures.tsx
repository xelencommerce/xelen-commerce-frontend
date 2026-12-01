import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import {
  AxiosError,
  type AxiosAdapter,
  type InternalAxiosRequestConfig,
} from 'axios';
import { vi } from 'vitest';
import { AppProviders } from '@/app/providers/AppProviders';
import { routeConfig } from '@/app/router/routes';
import { apiClient } from '@/lib/api/client';
import type { CurrentUser } from '@/features/auth/types/api';
export const fixtureToken = 'v'.repeat(43);
export const fixtureRegistrationId = '4c4f1fc1-f111-4111-8111-123456789abc';
export const fixtureUser: CurrentUser = {
  id: 'fixture-user',
  email: 'merchant@example.test',
  roles: [],
  permissions: [],
  memberships: [
    {
      tenantId: 'tenant-a',
      role: 'MERCHANT_ADMIN',
      permissions: ['merchant.profile.read'],
    },
  ],
  dashboard: '/merchant',
  mfaVerified: true,
  emailVerified: true,
  mfaMethod: 'TOTP',
};
export function installBrowserLock() {
  let tail = Promise.resolve();
  const request = vi.fn(
    (_name: string, _options: unknown, work: () => Promise<unknown>) => {
      const next = tail.then(work);
      tail = next.then(
        () => undefined,
        () => undefined,
      );
      return next;
    },
  );
  Object.defineProperty(navigator, 'locks', {
    configurable: true,
    value: { request },
  });
  return request;
}
export function fixtureHttpError(
  config: InternalAxiosRequestConfig,
  status: number,
  code: string,
) {
  return new AxiosError(
    'Fixture response',
    'ERR_BAD_RESPONSE',
    config,
    undefined,
    {
      config,
      status,
      statusText: 'Fixture',
      headers: {},
      data: {
        success: false,
        error: { code, message: 'Fixture error' },
        requestId: 'fixture-request',
      },
    },
  );
}
export function installAuthFixture(
  options: {
    authenticated?: boolean;
    registration?: boolean;
    verificationOnly?: boolean;
    user?: CurrentUser;
    reject?: (
      path: string,
      body: Record<string, unknown>,
    ) => { status: number; code: string } | undefined;
  } = {},
) {
  localStorage.clear();
  sessionStorage.clear();
  document.cookie = 'xelen_csrf=; Max-Age=0; path=/';
  installBrowserLock();
  let authenticated = options.authenticated ?? false;
  let registered = options.registration ?? false;
  let verified = false;
  let claimed = false;
  const requests: {
    path: string;
    body: Record<string, unknown>;
    protected: boolean;
  }[] = [];
  const original = apiClient.defaults.adapter;
  const adapter: AxiosAdapter = async (config) => {
    await Promise.resolve();
    const path = config.url ?? '';
    const body: Record<string, unknown> =
      typeof config.data === 'string'
        ? (JSON.parse(config.data) as Record<string, unknown>)
        : {};
    requests.push({ path, body, protected: config.authRequired === true });
    const rejected = options.reject?.(path, body);
    if (rejected)
      throw fixtureHttpError(config, rejected.status, rejected.code);
    let data: unknown;
    const issue = () => {
      authenticated = true;
      document.cookie = 'xelen_csrf=fixture-csrf; path=/';
      return {
        status: 'AUTHENTICATED',
        accessToken: 'fixture-memory-access',
        csrfToken: 'fixture-csrf',
        tokenType: 'Bearer',
        expiresIn: 900,
      };
    };
    if (path === '/auth/csrf') {
      document.cookie = 'xelen_csrf=fixture-csrf; path=/';
      data = { csrfToken: 'fixture-csrf' };
    } else if (path === '/auth/refresh') {
      if (!authenticated)
        throw fixtureHttpError(config, 401, 'AUTHENTICATION_REQUIRED');
      data = issue();
    } else if (path === '/auth/me') {
      if (!authenticated)
        throw fixtureHttpError(config, 401, 'AUTHENTICATION_REQUIRED');
      data = options.user ?? fixtureUser;
    } else if (path === '/auth/register') {
      registered = true;
      data = {
        status: 'REQUEST_ACCEPTED',
        message: 'Request accepted.',
        resendAfter: 45,
        registrationFlowId: fixtureRegistrationId,
        expiresIn: 3600,
      };
    } else if (path === `/auth/registration/${fixtureRegistrationId}/status`) {
      if (!registered)
        throw fixtureHttpError(config, 401, 'INVALID_REGISTRATION_FLOW');
      data = {
        status: claimed ? 'CLAIMED' : verified ? 'VERIFIED' : 'PENDING',
        expiresIn: 3590,
        email: 'merchant@example.test',
      };
    } else if (
      path === '/auth/verify-email' &&
      (registered || options.verificationOnly)
    ) {
      verified = true;
      data = { status: 'EMAIL_VERIFIED' };
    } else if (
      path === '/auth/login' ||
      path === '/auth/verify-email' ||
      path === `/auth/registration/${fixtureRegistrationId}/claim`
    ) {
      if (path.endsWith('/claim')) {
        if (!registered || !verified || claimed)
          throw fixtureHttpError(config, 409, 'REGISTRATION_CLAIMED');
        claimed = true;
      }
      data = {
        status:
          path === '/auth/login' ? 'MFA_REQUIRED' : 'MFA_ENROLLMENT_REQUIRED',
        challengeToken: 'c'.repeat(43),
        expiresIn: 600,
        availableMethods: [
          'TOTP',
          ...(path === '/auth/login' ? ['RECOVERY'] : []),
        ],
        unavailableMethods: [{ method: 'SMS', code: 'SMS_UNAVAILABLE' }],
      };
    } else if (path === '/auth/mfa/totp/setup')
      data = {
        status: 'ENROLLMENT_PENDING',
        otpauthUri: 'otpauth://totp/fixture?secret=JBSWY3DPEHPK3PXP',
        qrCodeDataUrl:
          'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jkL0AAAAASUVORK5CYII=',
        expiresIn: 590,
      };
    else if (path === '/auth/mfa/totp/confirm')
      data = { ...issue(), recoveryCodes: ['AAAAAA-BBBBBB-CCCCCC-DDDDDD'] };
    else if (path === '/auth/mfa/verify') data = issue();
    else if (path === '/auth/mfa/challenge')
      data = { status: 'CODE_REQUIRED', method: body.method };
    else if (
      path === '/auth/logout' ||
      path === '/auth/logout-all' ||
      path === '/auth/reset-password'
    ) {
      authenticated = false;
      data = {
        status:
          path === '/auth/reset-password' ? 'PASSWORD_CHANGED' : 'SIGNED_OUT',
      };
    } else
      data = {
        status: 'REQUEST_ACCEPTED',
        message: 'If eligible, an email will be delivered.',
        resendAfter: 45,
      };
    return {
      config,
      status: 200,
      statusText: 'OK',
      headers: {},
      data: { success: true, data },
    };
  };
  apiClient.defaults.adapter = adapter;
  return {
    requests,
    completeVerification: () => {
      verified = true;
    },
    restore: () => {
      if (original) apiClient.defaults.adapter = original;
      else delete apiClient.defaults.adapter;
      localStorage.clear();
      sessionStorage.clear();
      document.cookie = 'xelen_csrf=; Max-Age=0; path=/';
    },
  };
}
export function mountAuthRoute(path: string) {
  const router = createMemoryRouter(routeConfig, { initialEntries: [path] });
  const rendered = render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return { router, ...rendered };
}
