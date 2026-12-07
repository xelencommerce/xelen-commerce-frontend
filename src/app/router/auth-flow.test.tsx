import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it } from 'vitest';
import { installAuthFixture, mountAuthRoute } from '@/test/auth-fixtures';
const cleanup: (() => void)[] = [];
afterEach(() => {
  cleanup
    .splice(0)
    .reverse()
    .forEach((fn) => fn());
});
function setup(
  path: string,
  options?: Parameters<typeof installAuthFixture>[0],
) {
  const fixture = installAuthFixture(options);
  const mounted = mountAuthRoute(path);
  cleanup.push(fixture.restore, () => {
    mounted.unmount();
    mounted.router.dispose();
  });
  return { ...fixture, ...mounted, user: userEvent.setup() };
}
it('requires real password and MFA responses before entering a protected merchant route', async () => {
  const { user, router, requests } = setup('/login');
  await screen.findByRole('heading', { name: 'Welcome back' });
  await user.type(screen.getByLabelText('Email'), 'merchant@example.test');
  await user.type(
    screen.getByLabelText('Password', { exact: true }),
    'Example1!',
  );
  await user.click(screen.getByRole('button', { name: 'Log in' }));
  await screen.findByRole('heading', { name: 'Two-factor authentication' });
  expect(requests.some((item) => item.path === '/auth/me')).toBe(false);
  expect(
    screen.getByRole('button', { name: /Send a code to your phone/ }),
  ).toBeDisabled();
  await user.click(
    screen.getByRole('button', { name: /Use your authenticator app/ }),
  );
  await screen.findByRole('group', { name: '6-digit verification code' });
  await user.click(screen.getByLabelText('Digit 1 of 6'));
  await user.paste('123456');
  await user.click(screen.getByRole('button', { name: 'Verify' }));
  await screen.findByRole('heading', { name: 'Dashboard' });
  expect(router.state.location.pathname).toBe('/merchant');
  expect(
    requests.some((item) => item.path === '/auth/me' && item.protected),
  ).toBe(true);
  await user.click(
    screen.getByText('Merchant', { selector: '.md-profile-text small' }),
  );
  await user.click(screen.getByRole('button', { name: 'Log out' }));
  await screen.findByRole('heading', { name: 'Welcome back' });
  await waitFor(() =>
    expect(requests.some((item) => item.path === '/auth/logout')).toBe(true),
  );
  expect(localStorage.getItem('accessToken')).toBeNull();
  expect(sessionStorage.length).toBe(0);
});
it('shows invalid credentials without refreshing or exposing account status', async () => {
  const { user, requests } = setup('/login', {
    reject: (path) =>
      path === '/auth/login'
        ? { status: 401, code: 'INVALID_CREDENTIALS' }
        : undefined,
  });
  await screen.findByRole('heading', { name: 'Welcome back' });
  const before = requests.filter(
    (item) => item.path === '/auth/refresh',
  ).length;
  await user.type(screen.getByLabelText('Email'), 'merchant@example.test');
  await user.type(screen.getByLabelText('Password', { exact: true }), 'wrong');
  await user.click(screen.getByRole('button', { name: 'Log in' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Unable to sign in',
  );
  expect(requests.filter((item) => item.path === '/auth/refresh')).toHaveLength(
    before,
  );
  expect(screen.getByLabelText('Password', { exact: true })).toHaveValue('');
});
it('uses recovery request/reset contracts and removes sensitive URL tokens', async () => {
  const { user, router, requests } = setup('/forgot-password');
  await screen.findByRole('heading', { name: 'Reset your password' });
  await user.type(screen.getByLabelText('Email'), 'merchant@example.test');
  await user.click(screen.getByRole('button', { name: 'Send reset link' }));
  await screen.findByRole('heading', { name: 'Check your email' });
  expect(screen.getByRole('status')).toHaveTextContent(
    'delivery is not yet confirmed',
  );
  expect(screen.queryByText('Preview password reset')).not.toBeInTheDocument();
  await act(() => router.navigate('/reset-password#token=' + 'r'.repeat(43)));
  await screen.findByRole('heading', { name: 'Create new password' });
  await waitFor(() => expect(router.state.location.hash).toBe(''));
  await user.type(
    screen.getByLabelText('Password', { exact: true }),
    'Changed1!',
  );
  await user.type(
    screen.getByLabelText('Confirm password', { exact: true }),
    'Changed1!',
  );
  await user.click(screen.getByRole('button', { name: 'Reset password' }));
  expect(await screen.findByRole('status')).toHaveTextContent(
    'password has been changed',
  );
  expect(
    requests.find((item) => item.path === '/auth/reset-password')?.body.token,
  ).toHaveLength(43);
});
