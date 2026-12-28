import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it } from 'vitest';
import {
  fixtureUser,
  installAuthFixture,
  mountAuthRoute,
} from '@/test/auth-fixtures';
const cleanup: (() => void)[] = [];
afterEach(() =>
  cleanup
    .splice(0)
    .reverse()
    .forEach((fn) => fn()),
);
function setup(path = '/merchant', admin = false) {
  const fixture = installAuthFixture({
    authenticated: true,
    user: admin
      ? { ...fixtureUser, roles: ['SUPER_ADMIN'], memberships: [] }
      : fixtureUser,
  });
  const mounted = mountAuthRoute(path);
  cleanup.push(fixture.restore, () => {
    mounted.unmount();
    mounted.router.dispose();
  });
  return { ...fixture, ...mounted };
}
it('renders the retail reference with authenticated identity and no analytics requests', async () => {
  const fixture = setup();
  await screen.findByRole('heading', { name: 'Dashboard' });
  expect(screen.getByText('$48,234.50')).toBeVisible();
  expect(screen.getByText('1,053')).toBeVisible();
  expect(screen.getByText('4,286')).toBeVisible();
  expect(
    screen.getByText('merchant@example.test', {
      selector: '.md-profile-text strong',
    }),
  ).toBeVisible();
  expect(screen.queryByText('Sample data')).not.toBeInTheDocument();
  expect(
    fixture.requests.every((request) => request.path.startsWith('/auth/')),
  ).toBe(true);
  const user = userEvent.setup();
  await user.click(
    screen.getByRole('switch', { name: 'Compare reporting periods' }),
  );
  expect(
    screen.getByRole('region', { name: 'Comparison periods' }),
  ).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Monthly' }));
  expect(screen.getByText('$48,234.50')).toBeVisible();
  await user.click(
    screen.getByRole('button', { name: 'Collapse merchant sidebar' }),
  );
  expect(document.querySelector('.merchant-dashboard')).toHaveAttribute(
    'data-sidebar-collapsed',
    'true',
  );
  await user.click(screen.getByRole('button', { name: 'Add product' }));
  expect(screen.getByRole('dialog')).toHaveTextContent(
    'has not been connected',
  );
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
it('supports customization cancellation, widget removal, adding, reordering and saving', async () => {
  setup('/merchant?type=bookings');
  await screen.findByText('$18,420.00');
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Customize' }));
  let modal = screen.getByRole('dialog', { name: 'Customize dashboard' });
  await user.click(within(modal).getByRole('switch', { name: 'Show Revenue' }));
  await user.click(within(modal).getByRole('button', { name: 'Cancel' }));
  expect(screen.getByText('$18,420.00')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Customize' }));
  modal = screen.getByRole('dialog', { name: 'Customize dashboard' });
  await user.click(
    within(modal).getByRole('button', { name: 'Remove Revenue Over Time' }),
  );
  await user.click(
    within(modal).getByRole('button', { name: 'Move Revenue down' }),
  );
  await user.type(
    within(modal).getByRole('textbox', { name: 'Search widgets' }),
    'acquisition',
  );
  await user.click(
    within(modal).getByRole('button', { name: 'Add Customer acquisition' }),
  );
  await user.click(within(modal).getByRole('button', { name: 'Save layout' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(
    screen.queryByRole('group', { name: 'Revenue over time' }),
  ).not.toBeInTheDocument();
  expect(
    screen.getByRole('group', { name: 'Customer acquisition' }),
  ).toBeVisible();
  expect(
    [...document.querySelectorAll('.md-section')]
      .map((el) => el.getAttribute('data-section'))
      .slice(0, 3),
  ).toEqual(['channels', 'activity', 'revenue']);
});
it('paginates actual digital fixtures and preserves reference navigation through browser history', async () => {
  const fixture = setup('/merchant?type=digital');
  await screen.findByText('$22,960.00');
  const user = userEvent.setup();
  await user.click(
    screen.getByRole('button', { name: 'Next Top offers page' }),
  );
  expect(screen.getByText('Sample offer 11')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Top offers page 1' }));
  expect(screen.getByText('Instagram Growth Masterclass')).toBeVisible();
  await act(() => fixture.router.navigate('/merchant?type=bookings'));
  expect(await screen.findByText('$18,420.00')).toBeVisible();
  await act(() => fixture.router.navigate(-1));
  expect(await screen.findByText('$22,960.00')).toBeVisible();
});
it('restricts the operator reference to TOTP Super Admin and disables business actions', async () => {
  setup('/admin/merchant-dashboard?type=digital', true);
  await screen.findByRole('heading', { name: 'Dashboard' });
  expect(screen.getByText(/Operator read view/)).toBeVisible();
  expect(screen.getByRole('button', { name: 'Customize' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Subscription' })).toBeDisabled();
  expect(
    screen.queryByRole('button', { name: 'Add product' }),
  ).not.toBeInTheDocument();
  expect(
    screen.getByRole('link', { name: 'Back to Operator Dashboard' }),
  ).toHaveAttribute('href', '/admin');
});
it('denies a merchant attempting to open the operator reference directly', async () => {
  setup('/admin/merchant-dashboard');
  expect(
    await screen.findByRole('heading', { name: 'Workspace access required' }),
  ).toBeVisible();
  expect(screen.queryByText('$48,234.50')).not.toBeInTheDocument();
});
