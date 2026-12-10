import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import {
  fixtureUser,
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
  return { ...mounted, ...fixture };
}
describe('application routes', () => {
  it.each([
    ['/login', 'Welcome back'],
    ['/register', 'Sign up to Zellen'],
    ['/forgot-password', 'Reset your password'],
    ['/forgot-password/check-email', 'Check your email'],
    ['/register/check-email', 'Check your email'],
    ['/reset-password', 'Create new password'],
    ['/verify-email', 'Verify your email'],
  ])('renders %s in the unchanged auth shell', async (path, heading) => {
    setup(path);
    expect(
      await screen.findByRole('heading', { level: 1, name: heading }),
    ).toBeVisible();
    expect(screen.getByRole('main', { name: 'Authentication' })).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Skip to content' }),
    ).toHaveAttribute('href', '#main-content');
  });
  it.each([
    '/login/verify',
    '/register/verify',
    '/register/authenticator',
    '/register/verify/authenticator',
  ])(
    'cannot bypass challenge verification with direct URL %s',
    async (path) => {
      setup(path);
      expect(
        await screen.findByRole('heading', { name: 'Restart verification' }),
      ).toBeVisible();
    },
  );
  it('redirects the root to login', async () => {
    const { router } = setup('/');
    await screen.findByRole('heading', { name: 'Welcome back' });
    expect(router.state.location.pathname).toBe('/login');
  });
  it('provides the shared 404 fallback', async () => {
    setup('/unknown');
    expect(
      await screen.findByRole('heading', { name: 'Page not found' }),
    ).toBeVisible();
  });
  it.each(['/admin', '/merchant'])(
    'protects anonymous access to %s',
    async (path) => {
      const { router } = setup(path);
      await screen.findByRole('heading', { name: 'Welcome back' });
      expect(router.state.location.pathname).toBe('/login');
    },
  );
  it('restores the verified merchant session but denies Super Admin navigation', async () => {
    setup('/admin', { authenticated: true });
    expect(
      await screen.findByRole('heading', { name: 'Workspace access required' }),
    ).toBeVisible();
  });
  it('requires TOTP even when a recovery-authenticated user has the platform role', async () => {
    setup('/admin', {
      authenticated: true,
      user: { ...fixtureUser, roles: ['SUPER_ADMIN'], mfaMethod: 'RECOVERY' },
    });
    expect(
      await screen.findByRole('heading', { name: 'Workspace access required' }),
    ).toBeVisible();
  });
  it('restores a TOTP Super Admin and accepts the existing backend destination hint', async () => {
    setup('/admin/master-dashboard', {
      authenticated: true,
      user: {
        ...fixtureUser,
        roles: ['SUPER_ADMIN'],
        mfaMethod: 'TOTP',
        dashboard: '/admin/master-dashboard',
      },
    });
    expect(
      await screen.findByRole('heading', { name: 'Master dashboard' }),
    ).toBeVisible();
  });
  it('accepts backend-authorized password-only staging review and keeps merchant access denied', async () => {
    const user = {
      ...fixtureUser,
      roles: ['SUPER_ADMIN'],
      mfaVerified: false,
      mfaMethod: null,
      stagingReview: {
        expiresAt: new Date(Date.now() + 3600000).toISOString(),
      },
    };
    const { router, requests } = setup('/login', {
      passwordReview: true,
      user,
    });
    const events = userEvent.setup();
    await events.type(
      await screen.findByLabelText('Email', { exact: true }),
      user.email,
    );
    await events.type(
      screen.getByLabelText('Password', { exact: true }),
      'Example1!',
    );
    await events.click(screen.getByRole('button', { name: /^Log in$/ }));
    expect(
      await screen.findByRole('heading', { name: 'Master dashboard' }),
    ).toBeVisible();
    expect(
      screen.queryByText(/Temporary staging review/),
    ).not.toBeInTheDocument();
    expect(requests.some((item) => item.path.startsWith('/auth/mfa/'))).toBe(
      false,
    );
    await router.navigate('/merchant');
    expect(
      await screen.findByRole('heading', { name: 'Workspace access required' }),
    ).toBeVisible();
  });
  it('denies expired review even when the account has the platform role', async () => {
    setup('/admin', {
      authenticated: true,
      user: {
        ...fixtureUser,
        roles: ['SUPER_ADMIN'],
        mfaVerified: false,
        mfaMethod: null,
        stagingReview: { expiresAt: new Date(Date.now() - 1000).toISOString() },
      },
    });
    expect(
      await screen.findByRole('heading', {
        name: /Welcome back|Workspace access required/,
      }),
    ).toBeVisible();
  });
});

it('single-flights initial restoration under React Strict Mode', async () => {
  const { StrictMode } = await import('react');
  const { render } = await import('@testing-library/react');
  const { createMemoryRouter, RouterProvider } = await import('react-router');
  const { AppProviders } = await import('../providers/AppProviders');
  const { routeConfig } = await import('./routes');
  const fixture = installAuthFixture();
  const router = createMemoryRouter(routeConfig, {
    initialEntries: ['/login'],
  });
  const mounted = render(
    <StrictMode>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </StrictMode>,
  );
  cleanup.push(fixture.restore, () => {
    mounted.unmount();
    router.dispose();
  });
  await screen.findByRole('heading', { name: 'Welcome back' });
  await (
    await import('@testing-library/react')
  ).waitFor(() =>
    expect(
      fixture.requests.filter((item) => item.path === '/auth/refresh'),
    ).toHaveLength(1),
  );
  expect(
    fixture.requests.filter((item) => item.path === '/auth/refresh'),
  ).toHaveLength(1);
});
