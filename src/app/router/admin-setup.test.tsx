import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it } from 'vitest';
import {
  fixtureUser,
  installAuthFixture,
  mountAuthRoute,
} from '@/test/auth-fixtures';
const cleanups: (() => void)[] = [];
afterEach(() =>
  cleanups
    .splice(0)
    .reverse()
    .forEach((cleanup) => cleanup()),
);
function setup(
  mode: 'CREATE' | 'CONFIRM',
  options: Parameters<typeof installAuthFixture>[0] = {},
  path = '/super-admin/setup#token=' + 's'.repeat(43),
  pendingLogout?: 'true' | 'all',
) {
  const fixture = installAuthFixture({
    adminSetup: mode,
    user: {
      ...fixtureUser,
      roles: ['SUPER_ADMIN'],
      memberships: [],
      dashboard: '/admin/master-dashboard',
    },
    ...options,
  });
  if (pendingLogout)
    localStorage.setItem('xelen.auth.logout-pending', pendingLogout);
  const mounted = mountAuthRoute(path);
  cleanups.push(fixture.restore, () => {
    mounted.unmount();
    mounted.router.dispose();
  });
  return { ...fixture, ...mounted, user: userEvent.setup() };
}
it('captures a setup link privately, does not consume on open, validates a new password and reuses QR/OTP/recovery screens', async () => {
  const { user, requests, router } = setup('CREATE');
  await screen.findByLabelText('Password', { exact: true });
  await waitFor(() => expect(router.state.location.hash).toBe(''));
  expect(
    requests.filter((request) => request.path.endsWith('/accept')),
  ).toHaveLength(0);
  await user.type(
    screen.getByLabelText('Password', { exact: true }),
    'Example1!',
  );
  await user.type(screen.getByLabelText('Confirm password'), 'different');
  await user.click(screen.getByRole('button', { name: 'Continue' }));
  expect(await screen.findByText('Passwords must match.')).toBeVisible();
  expect(
    requests.filter((request) => request.path.endsWith('/accept')),
  ).toHaveLength(0);
  await user.clear(screen.getByLabelText('Confirm password'));
  await user.type(screen.getByLabelText('Confirm password'), 'Example1!');
  await user.click(screen.getByRole('button', { name: 'Continue' }));
  await screen.findByRole('img', { name: /Scan to enroll/ });
  expect(
    requests.find((request) => request.path.endsWith('/accept'))?.body,
  ).toEqual({
    token: 's'.repeat(43),
    password: 'Example1!',
    confirmPassword: 'Example1!',
  });
  expect(
    requests.filter((request) => request.path === '/auth/mfa/totp/setup'),
  ).toHaveLength(1);
  await user.click(screen.getByRole('link', { name: 'Continue' }));
  await user.click(await screen.findByLabelText('Digit 1 of 6'));
  await user.paste('123456');
  await user.click(screen.getByRole('button', { name: 'Verify' }));
  await screen.findByRole('heading', { name: 'Save your recovery codes' });
  await user.click(screen.getByRole('checkbox', { name: /I have saved/ }));
  await user.click(screen.getByRole('button', { name: 'Continue' }));
  await screen.findByRole('heading', { name: 'Master dashboard' });
  expect(router.state.location.pathname).toBe('/admin');
  expect(JSON.stringify(localStorage)).not.toContain('Example1!');
  expect(sessionStorage.length).toBe(0);
});
it('confirms the current password without a new-password field and retains the link on rejection', async () => {
  let reject = true;
  const { user, requests } = setup('CONFIRM', {
    reject: (path) =>
      path.endsWith('/accept') && reject
        ? { status: 401, code: 'INVALID_ADMIN_SETUP' }
        : undefined,
  });
  await user.type(
    await screen.findByLabelText('Current password'),
    'Current1!',
  );
  expect(screen.queryByLabelText('Confirm password')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Continue' }));
  await screen.findByRole('alert');
  expect(screen.getByLabelText('Current password')).toHaveValue('');
  expect(
    requests.filter((request) => request.path.endsWith('/accept')),
  ).toHaveLength(1);
  reject = false;
  await user.type(screen.getByLabelText('Current password'), 'Current1!');
  await user.click(screen.getByRole('button', { name: 'Continue' }));
  await screen.findByRole('img', { name: /Scan to enroll/ });
  expect(
    requests.find((request) => request.path.endsWith('/accept'))?.body
      .confirmPassword,
  ).toBeUndefined();
});
it('requires sign-out before inspecting or consuming an invitation for another identity', async () => {
  const { user, requests } = setup('CREATE', { authenticated: true });
  await screen.findByText(/Sign out of the current account/);
  expect(
    requests.some((request) => request.path.startsWith('/auth/admin-setup/')),
  ).toBe(false);
  await user.click(
    screen.getByRole('button', { name: 'Sign out and continue setup' }),
  );
  await screen.findByLabelText('Confirm password');
  expect(requests.some((request) => request.path === '/auth/logout')).toBe(
    true,
  );
  expect(requests.some((request) => request.path.endsWith('/accept'))).toBe(
    false,
  );
});
it('shows an operator restart state for missing and expired invitations without consuming them', async () => {
  const { requests } = setup('CREATE', {}, '/super-admin/setup');
  await screen.findByText(/Reopen your administrator setup email/);
  expect(
    requests.some((request) => request.path.startsWith('/auth/admin-setup/')),
  ).toBe(false);
});

it('keeps invalid or expired links in a safe operator-resend state', async () => {
  const { requests } = setup('CREATE', {
    reject: (path) =>
      path.endsWith('/context')
        ? { status: 401, code: 'INVALID_ADMIN_SETUP' }
        : undefined,
  });
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'ask the authorized operator',
  );
  expect(
    screen.queryByRole('button', { name: 'Continue' }),
  ).not.toBeInTheDocument();
  expect(requests.some((request) => request.path.endsWith('/accept'))).toBe(
    false,
  );
});

it('keeps a pending invitation private until sign-out is confirmed, then resumes without consuming it', async () => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const { user, requests } = setup(
    'CREATE',
    { waitForRestore: () => gate },
    '/super-admin/setup#token=' + 's'.repeat(43),
    'true',
  );
  const retry = await screen.findByRole('button', {
    name: 'Complete sign-out and continue setup',
  });
  expect(document.querySelectorAll('.auth-feedback')).toHaveLength(1);
  expect(
    requests.some((request) => request.path.startsWith('/auth/admin-setup/')),
  ).toBe(false);
  await user.click(retry);
  await waitFor(() =>
    expect(requests.some((request) => request.path === '/auth/refresh')).toBe(
      true,
    ),
  );
  expect(
    requests.some((request) => request.path.startsWith('/auth/admin-setup/')),
  ).toBe(false);
  expect(retry).toBeDisabled();
  await act(async () => {
    release();
    await gate;
  });
  await screen.findByLabelText('Confirm password');
  expect(localStorage.getItem('xelen.auth.logout-pending')).toBeNull();
  expect(
    requests.find((request) => request.path.endsWith('/context'))?.body.token,
  ).toBe('s'.repeat(43));
  expect(requests.some((request) => request.path.endsWith('/accept'))).toBe(
    false,
  );
});
it('retains the invitation and an actionable recovery button after a sign-out failure', async () => {
  let failed = true;
  const { user, requests } = setup(
    'CREATE',
    {
      reject: (path) =>
        path === '/auth/refresh' && failed
          ? { status: 503, code: 'API_UNAVAILABLE' }
          : undefined,
    },
    '/super-admin/setup#token=' + 's'.repeat(43),
    'true',
  );
  await user.click(
    await screen.findByRole('button', {
      name: 'Complete sign-out and continue setup',
    }),
  );
  await screen.findByText(
    'Sign-in is temporarily unavailable. Please try again later.',
  );
  expect(document.querySelectorAll('.auth-feedback')).toHaveLength(1);
  expect(localStorage.getItem('xelen.auth.logout-pending')).toBe('true');
  expect(
    requests.some((request) => request.path.startsWith('/auth/admin-setup/')),
  ).toBe(false);
  failed = false;
  await user.click(
    screen.getByRole('button', {
      name: 'Complete sign-out and continue setup',
    }),
  );
  await screen.findByLabelText('Confirm password');
  expect(
    requests.find((request) => request.path.endsWith('/context'))?.body.token,
  ).toBe('s'.repeat(43));
  expect(requests.some((request) => request.path.endsWith('/accept'))).toBe(
    false,
  );
});
it('preserves a pending logout-all request when continuing administrator setup', async () => {
  const { user, requests } = setup(
    'CREATE',
    { authenticated: true },
    '/super-admin/setup#token=' + 's'.repeat(43),
    'all',
  );
  await user.click(
    await screen.findByRole('button', {
      name: 'Complete sign-out and continue setup',
    }),
  );
  await screen.findByLabelText('Confirm password');
  expect(requests.some((request) => request.path === '/auth/logout-all')).toBe(
    true,
  );
  expect(requests.some((request) => request.path === '/auth/logout')).toBe(
    false,
  );
  expect(requests.some((request) => request.path === '/auth/me')).toBe(false);
  expect(requests.some((request) => request.path.endsWith('/accept'))).toBe(
    false,
  );
});
