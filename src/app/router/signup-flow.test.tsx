import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it } from 'vitest';
import {
  fixtureToken,
  installAuthFixture,
  mountAuthRoute,
} from '@/test/auth-fixtures';
const cleanup: (() => void)[] = [];
afterEach(() => {
  cleanup
    .splice(0)
    .reverse()
    .forEach((fn) => fn());
});
it('registers pending, verifies email explicitly, enrolls a real QR contract, and saves recovery codes before entry', async () => {
  const fixture = installAuthFixture();
  const mounted = mountAuthRoute('/register');
  const user = userEvent.setup();
  cleanup.push(fixture.restore, () => {
    mounted.unmount();
    mounted.router.dispose();
  });
  await screen.findByRole('heading', { name: 'Sign up to Zellen' });
  await user.type(screen.getByLabelText('Email'), 'merchant@example.test');
  await user.type(
    screen.getByLabelText('Create password', { exact: true }),
    'Example1!',
  );
  await user.type(
    screen.getByLabelText('Confirm password', { exact: true }),
    'Example1!',
  );
  await user.click(screen.getByRole('button', { name: 'Sign up' }));
  await screen.findByRole('heading', { name: 'Check your email' });
  expect(fixture.requests.some((item) => item.path === '/auth/me')).toBe(false);
  const registration = fixture.requests.find(
    (item) => item.path === '/auth/register',
  );
  expect(Object.keys(registration?.body ?? {}).sort()).toEqual([
    'confirmPassword',
    'email',
    'password',
  ]);
  await act(() =>
    mounted.router.navigate('/verify-email?token=' + fixtureToken),
  );
  await screen.findByRole('heading', { name: 'Verify your email' });
  await waitFor(() => expect(mounted.router.state.location.search).toBe(''));
  expect(
    fixture.requests.some((item) => item.path === '/auth/verify-email'),
  ).toBe(false);
  await user.click(screen.getByRole('button', { name: 'Verify email' }));
  await screen.findByRole('heading', { name: 'Email verified' });
  expect(screen.getByText(/Return to your original browser/)).toBeVisible();
  await user.click(
    screen.getByRole('link', { name: 'Continue signup in this tab' }),
  );
  await screen.findByRole('heading', { name: 'Two-factor authentication' });
  expect(
    screen.getByRole('button', { name: /Connect your phone/ }),
  ).toBeDisabled();
  await user.click(
    screen.getByRole('button', { name: /Set up authenticator app/ }),
  );
  const qr = await screen.findByRole('img', { name: /Scan to enroll/ });
  expect(qr).toHaveAttribute(
    'src',
    expect.stringContaining('data:image/png;base64,'),
  );
  await user.click(screen.getByRole('link', { name: 'Continue' }));
  await screen.findByRole('group', { name: '6-digit verification code' });
  await user.click(screen.getByLabelText('Digit 1 of 6'));
  await user.paste('123456');
  await user.click(screen.getByRole('button', { name: 'Verify' }));
  await screen.findByRole('heading', { name: 'Save your recovery codes' });
  expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
  await user.click(screen.getByRole('checkbox', { name: /I have saved/ }));
  await user.click(screen.getByRole('button', { name: 'Continue' }));
  await screen.findByRole('heading', { name: 'Dashboard' });
  expect(
    fixture.requests.some(
      (item) =>
        !item.path.startsWith('/auth/') &&
        item.path !== '/merchants/tenant-a/business-profile',
    ),
  ).toBe(false);
  expect(sessionStorage.length).toBe(0);
  expect(
    Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)),
  ).not.toContain('accessToken');
});
it('retains business document previews exclusively beneath the development route', async () => {
  const fixture = installAuthFixture();
  const mounted = mountAuthRoute('/__preview/auth/business');
  cleanup.push(fixture.restore, () => {
    mounted.unmount();
    mounted.router.dispose();
  });
  await screen.findByRole('heading', { name: 'Tell us about your business' });
  expect(
    screen.getByText(/preview/i, { selector: '.auth-feedback span' }),
  ).toBeInTheDocument();
  await act(() => mounted.router.navigate('/register/business'));
  expect(
    await screen.findByRole('heading', { name: 'Page not found' }),
  ).toBeVisible();
});

it('does not claim an email was sent when configuration is unavailable', async () => {
  const fixture = installAuthFixture({
    reject: (path) =>
      path === '/auth/register'
        ? { status: 503, code: 'EMAIL_UNAVAILABLE' }
        : undefined,
  });
  const mounted = mountAuthRoute('/register');
  const user = userEvent.setup();
  cleanup.push(fixture.restore, () => {
    mounted.unmount();
    mounted.router.dispose();
  });
  await screen.findByRole('heading', { name: 'Sign up to Zellen' });
  await user.type(screen.getByLabelText('Email'), 'merchant@example.test');
  await user.type(
    screen.getByLabelText('Create password', { exact: true }),
    'Example1!',
  );
  await user.type(
    screen.getByLabelText('Confirm password', { exact: true }),
    'Example1!',
  );
  await user.click(screen.getByRole('button', { name: 'Sign up' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Email delivery is unavailable',
  );
  expect(mounted.router.state.location.pathname).toBe('/register');
  expect(
    screen.queryByRole('heading', { name: 'Check your email' }),
  ).not.toBeInTheDocument();
});
