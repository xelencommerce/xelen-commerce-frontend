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
  path: string,
  options?: Parameters<typeof installAuthFixture>[0],
) {
  const fixture = installAuthFixture(options);
  const mounted = mountAuthRoute(path);
  cleanups.push(fixture.restore, () => {
    mounted.unmount();
    mounted.router.dispose();
  });
  return { ...fixture, ...mounted };
}
it('retries pending sign-out in the background while keeping the login form clear', async () => {
  let attempts = 0;
  const fixture = installAuthFixture({
    authenticated: true,
    reject: (path) => {
      if (path === '/auth/logout' && ++attempts === 1)
        return { status: 503, code: 'SERVICE_UNAVAILABLE' };
      return undefined;
    },
  });
  localStorage.setItem('xelen.auth.logout-pending', 'true');
  const mounted = mountAuthRoute('/login');
  cleanups.push(fixture.restore, () => {
    mounted.unmount();
    mounted.router.dispose();
  });
  expect(
    await screen.findByRole('heading', { name: 'Welcome back' }),
  ).toBeVisible();
  expect(
    screen.queryByText(/Sign-out confirmation is pending/),
  ).not.toBeInTheDocument();
  await waitFor(() => expect(attempts).toBe(2), { timeout: 5000 });
  await waitFor(() =>
    expect(localStorage.getItem('xelen.auth.logout-pending')).toBeNull(),
  );
  expect(mounted.router.state.location.pathname).toBe('/login');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
it('renders login immediately and holds an early valid submission until anonymous restoration completes', async () => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const fixture = setup('/login', { waitForRestore: () => gate });
  const user = userEvent.setup();
  await user.type(
    await screen.findByLabelText('Email'),
    'merchant@example.test',
  );
  await user.type(
    screen.getByLabelText('Password', { exact: true }),
    'Example1!',
  );
  await user.click(screen.getByRole('button', { name: 'Log in' }));
  expect(
    await screen.findByRole('dialog', { name: 'Signing in…' }),
  ).toBeVisible();
  expect(
    fixture.requests.filter((item) => item.path === '/auth/login'),
  ).toHaveLength(0);
  await act(async () => {
    release();
    await gate;
  });
  await screen.findByRole('heading', { name: 'Two-factor authentication' });
  expect(
    fixture.requests.filter((item) => item.path === '/auth/login'),
  ).toHaveLength(1);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
it('does not submit credentials if background restoration discovers an existing identity', async () => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const fixture = setup('/register', {
    authenticated: true,
    waitForRestore: () => gate,
  });
  const user = userEvent.setup();
  await user.type(
    await screen.findByLabelText('Email'),
    'another@example.test',
  );
  await user.type(
    screen.getByLabelText('Create password', { exact: true }),
    'Example1!',
  );
  await user.type(
    screen.getByLabelText('Confirm password', { exact: true }),
    'Example1!',
  );
  await user.click(screen.getByRole('button', { name: 'Sign up' }));
  await act(async () => {
    release();
    await gate;
  });
  await screen.findByRole('heading', { name: 'Dashboard' });
  expect(fixture.requests.some((item) => item.path === '/auth/register')).toBe(
    false,
  );
});
it('renders fixed Figma values, switches V1/Bento and keeps date selection independent without dashboard requests', async () => {
  const fixture = setup('/admin?data=figma-demo', {
    authenticated: true,
    user: {
      ...fixtureUser,
      roles: ['SUPER_ADMIN'],
      dashboard: '/admin/master-dashboard',
    },
  });
  await screen.findByRole('heading', { name: 'Master dashboard' });
  await screen.findByText('Apex Retail Solutions');
  expect(
    screen.getByText('4,821', { selector: '.dashboard-kpi-value strong' }),
  ).toBeVisible();
  expect(screen.queryByText('Sample data')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('Dashboard data')).not.toBeInTheDocument();
  expect(screen.queryByRole('note')).not.toBeInTheDocument();
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
  await user.click(screen.getByRole('button', { name: 'Weekly' }));
  expect(screen.getByText('$1.24M', { exact: true })).toBeVisible();
  await act(() =>
    fixture.router.navigate(
      '/admin?view=bento&sidebar=collapsed&period=weekly',
    ),
  );
  expect(document.querySelector('.admin-dashboard')).toHaveAttribute(
    'data-view',
    'bento',
  );
  expect(document.querySelector('.admin-dashboard')).toHaveAttribute(
    'data-sidebar-collapsed',
    'true',
  );
  expect(
    screen.getByRole('group', { name: /Platform GMV chart/ }),
  ).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Next risk alerts' }));
  expect(screen.getByText('Sample risk alert 9')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Next merchant page' }));
  await screen.findByText('Demo merchant 011');
  await act(() => fixture.router.navigate('/admin?view=v1&sidebar=collapsed'));
  await act(() => fixture.router.navigate(-1));
  expect(document.querySelector('.admin-dashboard')).toHaveAttribute(
    'data-view',
    'bento',
  );
  expect(
    fixture.requests.some((item) => item.path.startsWith('/super-admin/')),
  ).toBe(false);
  expect(fixture.router.state.location.search).not.toContain('data=');
});
it('opens the Bento URL directly with fixed figures even for an empty historical date selection', async () => {
  setup(
    '/admin?view=bento&sidebar=collapsed&period=custom&from=2020-01-01&to=2020-01-02',
    { authenticated: true, user: { ...fixtureUser, roles: ['SUPER_ADMIN'] } },
  );
  expect(await screen.findByText('$1.24M', { exact: true })).toBeVisible();
  expect(document.querySelector('.admin-dashboard')).toHaveAttribute(
    'data-view',
    'bento',
  );
  expect(screen.getByRole('button', { name: 'Custom' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});
it('validates and saves the authorized merchant profile through PATCH and refetches it', async () => {
  const fixture = setup('/merchant/account', { authenticated: true });
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('button', { name: 'Save business profile' }),
  );
  expect(await screen.findByText('Enter your business name.')).toBeVisible();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  await user.type(
    screen.getByLabelText('Business name'),
    'My verified business',
  );
  await user.selectOptions(screen.getByLabelText('Industry'), 'Other');
  await user.click(
    screen.getByRole('button', { name: 'Save business profile' }),
  );
  expect(await screen.findByText('Describe your industry.')).toBeVisible();
  await user.type(
    screen.getByLabelText('Describe your industry'),
    'Specialty services',
  );
  await user.click(
    screen.getByRole('button', { name: 'Save business profile' }),
  );
  await screen.findByText('Business profile saved.');
  await waitFor(() =>
    expect(
      fixture.requests.filter(
        (item) => item.body.businessName === 'My verified business',
      ),
    ).toHaveLength(1),
  );
  expect(
    screen.getByText('My verified business', {
      selector: '.merchant-business-summary strong',
    }),
  ).toBeVisible();
});
it('requires explicit selection among multiple authorized merchants and clears the prior profile view', async () => {
  const member = fixtureUser.memberships[0]!;
  const fixture = setup('/merchant/account', {
    authenticated: true,
    user: {
      ...fixtureUser,
      memberships: [
        { ...member, name: 'First business' },
        { ...member, tenantId: 'tenant-b', name: 'Second business' },
      ],
    },
  });
  const selector = await screen.findByRole('combobox', {
    name: 'Select business',
  });
  expect(
    fixture.requests.some((item) => item.path.startsWith('/merchants/')),
  ).toBe(false);
  const user = userEvent.setup();
  await user.selectOptions(selector, 'tenant-a');
  await screen.findByRole('button', { name: 'Save business profile' });
  await user.type(
    screen.getByLabelText('Business name'),
    'Unsaved first business',
  );
  await user.selectOptions(selector, 'tenant-b');
  await waitFor(() =>
    expect(screen.getByLabelText('Business name')).toHaveValue(''),
  );
  expect(
    fixture.requests
      .filter((item) => item.path.startsWith('/merchants/'))
      .map((item) => item.path),
  ).toEqual([
    '/merchants/tenant-a/business-profile',
    '/merchants/tenant-b/business-profile',
  ]);
});
