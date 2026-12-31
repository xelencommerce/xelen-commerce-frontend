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
function setup(
  path: string,
  role: 'admin' | 'merchant' | 'recovery' = 'admin',
) {
  const fixture = installAuthFixture({
    authenticated: true,
    user:
      role === 'merchant'
        ? fixtureUser
        : {
            ...fixtureUser,
            roles: ['SUPER_ADMIN'],
            memberships: [],
            mfaMethod: role === 'recovery' ? 'RECOVERY' : 'TOTP',
          },
  });
  const mounted = mountAuthRoute(path);
  cleanup.push(fixture.restore, () => {
    mounted.unmount();
    mounted.router.dispose();
  });
  return { ...mounted, ...fixture };
}
it('opens the customer database under the store shell and selected Sarah profile without business requests', async () => {
  const fixture = setup('/admin/products-store');
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('button', {
      name: 'Customer Database',
    }),
  );
  expect(
    await screen.findByRole('heading', { name: 'Customer Database' }),
  ).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Sarah Johnson' }));
  expect(
    await screen.findByRole('heading', { level: 1, name: 'Sarah Johnson' }),
  ).toBeVisible();
  expect(screen.getByText('Customer · ID CUS-10482')).toBeVisible();
  await user.click(screen.getByRole('link', { name: 'Back to customers' }));
  expect(
    await screen.findByRole('heading', { name: 'Customer Database' }),
  ).toBeVisible();
  expect(fixture.requests.every((r) => r.path.startsWith('/auth/'))).toBe(true);
});
it('applies the return filter draft without invisible amount constraints and discards cancelled changes', async () => {
  setup('/admin/products-store?tab=returns');
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: 'Filters' }));
  await user.click(screen.getByRole('button', { name: 'Customer filter' }));
  await user.click(
    screen.getByRole('menuitemcheckbox', {
      name: 'Sarah Johnson',
    }),
  );
  await user.keyboard('{Escape}');
  await user.click(
    within(screen.getByRole('dialog', { name: 'Filters' })).getByRole(
      'button',
      { name: 'Apply' },
    ),
  );
  const table = screen.getByRole('region', { name: 'Return Requests table' });
  expect(table).toHaveTextContent('RTN-0341');
  expect(table).not.toHaveTextContent('RTN-0342');
});
it('changes a pending return only after local confirmation and retains the list status', async () => {
  setup('/admin/products-store/returns/RTN-0341');
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('button', { name: 'Approve Return' }),
  );
  await user.click(
    screen.getByRole('button', { name: 'Confirm sample approval' }),
  );
  expect(screen.getByRole('status')).toHaveTextContent('No refund');
  expect(screen.getByRole('button', { name: 'Approve Return' })).toBeDisabled();
  await user.click(screen.getByRole('link', { name: 'Back to returns' }));
  expect(
    await screen.findByRole('row', { name: /RTN-0341/ }),
  ).toHaveTextContent('Approved');
});
it('saves segment definitions locally, discards cancelled drafts and adds notes under the verified identity', async () => {
  const fixture = setup('/admin/products-store?tab=customers');
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: 'Segment' }));
  await user.type(screen.getByLabelText('Segment 1 name'), 'VIP');
  await user.click(screen.getByRole('button', { name: 'Segment 1 rule' }));
  await user.click(screen.getByRole('menuitemradio', { name: 'Spent over' }));
  await user.type(screen.getByLabelText('Segment 1 value'), '1000');
  expect(screen.getByLabelText('Segment 1 customers count')).not.toHaveValue(
    '',
  );
  await user.click(screen.getByRole('button', { name: 'Save' }));
  await user.click(screen.getByRole('button', { name: 'Segment' }));
  expect(screen.getByLabelText('Segment 1 name')).toHaveValue('VIP');
  await user.clear(screen.getByLabelText('Segment 1 name'));
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  await user.click(screen.getByRole('button', { name: 'Sarah Johnson' }));
  await user.click(await screen.findByRole('button', { name: 'Add Note' }));
  await user.type(screen.getByLabelText('Customer note'), 'Local sample note');
  await user.click(
    within(screen.getByRole('dialog', { name: 'Add Note' })).getByRole(
      'button',
      { name: 'Add Note' },
    ),
  );
  expect(screen.getByText('Local sample note')).toBeVisible();
  expect(screen.getByText('Added by ' + fixtureUser.email)).toBeVisible();
  await act(() =>
    fixture.router.navigate(
      '/admin/products-store?tab=customers&store=popshop',
    ),
  );
  expect(
    await screen.findByRole('button', {
      name: 'Sample customer 1',
    }),
  ).toBeVisible();
  expect(screen.queryByText('Local sample note')).not.toBeInTheDocument();
});
it('preserves sample chat drafts between profile tabs and truthfully reports local sending', async () => {
  setup('/admin/products-store/customers/CUS-10482?profile=chat');
  const user = userEvent.setup();
  await user.type(
    await screen.findByRole('textbox', { name: 'Reply' }),
    'Sample reply',
  );
  await user.click(screen.getByRole('button', { name: 'General' }));
  await user.click(screen.getByRole('button', { name: 'Chat' }));
  expect(screen.getByRole('textbox', { name: 'Reply' })).toHaveValue(
    'Sample reply',
  );
  await user.click(screen.getByRole('button', { name: 'Send' }));
  expect(screen.getByRole('status')).toHaveTextContent('No message was sent');
  await user.click(screen.getByRole('button', { name: 'Internal Notes' }));
  await user.type(
    screen.getByRole('textbox', { name: 'Internal note' }),
    'Sample internal note',
  );
  await user.click(screen.getByRole('button', { name: 'Add note' }));
  expect(
    screen.getByRole('region', { name: 'Internal notes' }),
  ).toHaveTextContent('Sample internal note');
});
it('offers the approved subscription overview with actual sample filtering, no billing actions or business requests', async () => {
  const fixture = setup('/admin/subscriptions');
  const user = userEvent.setup();
  await screen.findByRole('heading', { name: 'Subscription Management' });
  await user.type(
    screen.getByRole('searchbox', { name: 'Search subscription plans' }),
    'Premium',
  );
  expect(
    screen.getByRole('region', { name: 'Subscription plans table' }),
  ).toHaveTextContent('$299.00');
  expect(
    screen.queryByRole('button', { name: 'Basic' }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Create Plan' }));
  expect(
    await screen.findByRole('heading', { name: 'Create Subscription Plan' }),
  ).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Create Plan' }));
  expect(screen.getByText('Plan name is required.')).toBeVisible();
  expect(screen.getByText('Enter a subscription price.')).toBeVisible();
  expect(fixture.requests.every((r) => r.path.startsWith('/auth/'))).toBe(true);
});
it.each(['merchant', 'recovery'] as const)(
  'blocks %s from the new subscription route',
  async (role) => {
    setup('/admin/subscriptions', role);
    expect(
      await screen.findByRole('heading', { name: 'Workspace access required' }),
    ).toBeVisible();
    expect(screen.queryByText('Premium')).not.toBeInTheDocument();
  },
);

it('opens notifications from the dashboard and keeps reads within the workspace session', async () => {
  const fixture = setup('/admin');
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('button', { name: 'Notifications' }),
  );
  await user.click(await screen.findByRole('button', { name: 'Unread (5)' }));
  const search = screen.getByRole('searchbox', {
    name: 'Search notifications',
  });
  await user.type(search, 'GlobalTech');
  await user.click(
    screen.getByRole('button', { name: /GlobalTech Inc.*unread/ }),
  );
  expect(screen.getByText('No results found.')).toBeVisible();
  await user.clear(search);
  expect(screen.getByRole('button', { name: 'Unread (4)' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Mark all as read' }));
  expect(
    screen.getByRole('button', { name: 'Mark all as read' }),
  ).toBeDisabled();
  await act(() => fixture.router.navigate('/admin/admin-management'));
  await user.click(await screen.findByRole('link', { name: 'Notifications' }));
  expect(
    await screen.findByRole('button', { name: 'Unread (0)' }),
  ).toBeVisible();
  expect(fixture.requests.every((r) => r.path.startsWith('/auth/'))).toBe(true);
});

it('filters admin assignments and protects the active account from deactivation', async () => {
  const fixture = setup('/admin/admin-management');
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: 'Filters' }));
  await user.selectOptions(
    screen.getByRole('combobox', { name: 'Assigned regions' }),
    'Europe',
  );
  await user.click(screen.getByRole('button', { name: 'Apply' }));
  expect(screen.getByText('Sarah Chen')).toBeVisible();
  expect(screen.queryByText('James Park')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Filters (1)' }));
  await user.click(screen.getByRole('button', { name: 'Clear filters' }));
  await user.click(
    screen.getByRole('button', { name: 'Actions for Olaf Rivera (You)' }),
  );
  await user.click(screen.getByRole('menuitem', { name: 'Deactivate' }));
  const dialog = screen.getByRole('dialog');
  expect(
    within(dialog).getByRole('button', { name: 'Deactivate' }),
  ).toBeDisabled();
  expect(fixture.requests.every((r) => r.path.startsWith('/auth/'))).toBe(true);
});

it('requires confirmation before changing a merchant plan and keeps inactive plans unassignable', async () => {
  const fixture = setup('/admin/merchants/REF-MERCHANT-0001?tab=subscription');
  const user = userEvent.setup();
  expect(await screen.findByRole('radio', { name: /Starter/ })).toBeDisabled();
  const change = screen.getByRole('button', { name: 'Change Subscription' });
  expect(change).toBeDisabled();
  await user.click(screen.getByRole('radio', { name: /Premium/ }));
  expect(screen.getAllByLabelText('Included')).toHaveLength(30);
  await user.click(change);
  await user.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }),
  );
  expect(screen.getByRole('radio', { name: /Pro.*Current/ })).toBeDisabled();
  await user.click(change);
  await user.click(screen.getByRole('button', { name: 'Confirm Change' }));
  expect(
    screen.getByRole('radio', { name: /Premium.*Current/ }),
  ).toBeDisabled();
  expect(fixture.requests.every((r) => r.path.startsWith('/auth/'))).toBe(true);
});

it.each([
  '/admin/notifications',
  '/admin/admin-management',
  '/admin/alerts',
  '/admin/support',
])('keeps %s inside the protected workspace', async (path) => {
  setup(path, 'merchant');
  expect(
    await screen.findByRole('heading', { name: 'Workspace access required' }),
  ).toBeVisible();
});
