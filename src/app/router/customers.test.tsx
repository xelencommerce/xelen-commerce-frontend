import { act, screen, within } from '@testing-library/react';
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
function setup(path = '/merchant/customers', admin = false) {
  const fixture = installAuthFixture({
    authenticated: true,
    user: admin
      ? { ...fixtureUser, roles: ['SUPER_ADMIN'], memberships: [] }
      : fixtureUser,
  });
  const mounted = mountAuthRoute(path);
  cleanups.push(fixture.restore, () => {
    mounted.unmount();
    mounted.router.dispose();
  });
  return { ...fixture, ...mounted };
}
it('renders the exact reference rows and supports selection across pages without customer HTTP requests', async () => {
  const fixture = setup();
  await screen.findByRole('heading', { name: 'Customer Management' });
  expect(screen.getByText('Sarah Johnson')).toBeVisible();
  expect(screen.getByText('$1,847.23')).toBeVisible();
  const user = userEvent.setup();
  await user.click(
    screen.getByRole('checkbox', { name: 'Select Sarah Johnson' }),
  );
  expect(screen.getByRole('button', { name: 'Export Selected' })).toBeEnabled();
  await user.click(screen.getByRole('button', { name: 'Next Customers page' }));
  expect(screen.getByText('Emma Wilson')).toBeVisible();
  await user.click(
    screen.getByRole('checkbox', { name: 'Select Emma Wilson' }),
  );
  await user.click(screen.getByRole('button', { name: 'Customers page 1' }));
  expect(
    screen.getByRole('checkbox', { name: 'Select Sarah Johnson' }),
  ).toBeChecked();
  expect(screen.getByText('2 selected · 1 visible')).toBeVisible();
  expect(
    fixture.requests.every((request) => request.path.startsWith('/auth/')),
  ).toBe(true);
});
it('applies actual filter conditions and handles empty results, cancellation and Escape', async () => {
  setup();
  await screen.findByText('Sarah Johnson');
  const user = userEvent.setup();
  await user.click(
    screen.getByRole('checkbox', { name: 'Select Emma Williams' }),
  );
  const trigger = screen.getByRole('button', { name: 'Filters' });
  await user.click(trigger);
  const dialog = screen.getByRole('dialog', { name: 'Filters' });
  await user.selectOptions(
    within(dialog).getByRole('combobox', { name: 'Location' }),
    'Austin, TX',
  );
  await user.click(within(dialog).getByRole('button', { name: 'Apply' }));
  expect(screen.getByText('Emma Williams')).toBeVisible();
  expect(screen.queryByText('Sarah Johnson')).not.toBeInTheDocument();
  await user.click(screen.getByRole('checkbox', { name: 'Show Selected' }));
  expect(screen.getByRole('checkbox', { name: 'Show Selected' })).toBeChecked();
  await user.type(
    screen.getByRole('textbox', { name: 'Search customers' }),
    'nothing-matches',
  );
  expect(
    screen.getByRole('heading', { name: 'No customers found' }),
  ).toBeVisible();
  await user.click(
    screen.getByRole('button', { name: 'Clear search and filters' }),
  );
  expect(screen.getByText('Sarah Johnson')).toBeVisible();
  await user.click(trigger);
  await user.keyboard('{Escape}');
  expect(
    screen.queryByRole('dialog', { name: 'Filters' }),
  ).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
});
it('offers local segment editing and rejects claims of email delivery', async () => {
  const fixture = setup();
  await screen.findByText('Sarah Johnson');
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Segments' }));
  let dialog = screen.getByRole('dialog', { name: 'Customer Segment' });
  await user.click(within(dialog).getByRole('button', { name: 'Add Segment' }));
  await user.click(
    within(dialog).getByRole('button', { name: 'Segment 2 rule' }),
  );
  await user.click(screen.getByRole('menuitemradio', { name: 'Spent over' }));
  await user.click(
    within(dialog).getByRole('button', { name: 'Segment 2 rule' }),
  );
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  expect(dialog).toBeVisible();
  await user.type(
    within(dialog).getByRole('textbox', { name: 'Segment 2 name' }),
    'VIP sample',
  );
  await user.keyboard('{Escape}');
  await user.click(
    screen.getByRole('checkbox', { name: 'Select Sarah Johnson' }),
  );
  await user.click(screen.getByRole('button', { name: 'Apply Segment Tag' }));
  dialog = screen.getByRole('dialog', { name: 'Apply Segment Tag' });
  await user.selectOptions(
    within(dialog).getByRole('combobox', { name: 'Assigned segment' }),
    'VIP sample',
  );
  await user.click(within(dialog).getByRole('button', { name: 'Apply tag' }));
  expect(
    screen.getByText('VIP sample', { selector: '.customer-tag' }),
  ).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Export' }));
  dialog = screen.getByRole('dialog', { name: 'Export customer database' });
  await user.type(
    within(dialog).getByRole('textbox', { name: 'Send to email' }),
    'sample@example.test',
  );
  await user.click(within(dialog).getByRole('button', { name: 'Export' }));
  expect(within(dialog).getByRole('alert')).toHaveTextContent(
    'No email was sent',
  );
  expect(
    fixture.requests.every((request) => request.path.startsWith('/auth/')),
  ).toBe(true);
});
it('navigates to the correct customer and reproduces the reference profile, history and local notes', async () => {
  const fixture = setup('/merchant/customers?q=Emma+Wilson');
  await screen.findByText('Emma Wilson');
  const user = userEvent.setup();
  await user.click(
    screen.getByRole('button', { name: 'Actions for Emma Wilson' }),
  );
  expect(screen.getByRole('menuitem', { name: 'View' })).toHaveFocus();
  await user.click(screen.getByRole('menuitem', { name: 'View' }));
  await screen.findByRole('heading', { name: 'Customer Details' });
  expect(screen.getByText('emma.wilson@email.com')).toBeVisible();
  expect(screen.getByText('$4,827.50')).toBeVisible();
  await user.click(
    screen.getByRole('button', { name: 'Open Segment Tags History' }),
  );
  expect(
    screen.getByRole('dialog', { name: 'Segment Membership History' }),
  ).toHaveTextContent('Removed from: New Customer');
  await user.keyboard('{Escape}');
  await user.click(screen.getByRole('button', { name: 'Add Note' }));
  const dialog = screen.getByRole('dialog', { name: 'Add Note' });
  await user.type(
    within(dialog).getByRole('textbox', { name: 'Note' }),
    'Follow up with the sample customer.',
  );
  await user.click(within(dialog).getByRole('button', { name: 'Add Note' }));
  expect(
    await screen.findByText('Follow up with the sample customer.'),
  ).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Weekly' }));
  expect(screen.getByText('$4,827.50')).toBeVisible();
  await user.click(screen.getByRole('link', { name: 'Go back' }));
  expect(fixture.router.state.location.search).toContain('Emma');
  expect(
    fixture.requests.every((request) => request.path.startsWith('/auth/')),
  ).toBe(true);
});
it('keeps operator samples read-only and rejects merchants from the Super Admin reference', async () => {
  const fixture = setup('/admin/merchant-dashboard/customers/CUS-10482', true);
  await screen.findByRole('heading', { name: 'Customer Details' });
  expect(screen.getByRole('button', { name: 'Add Note' })).toBeDisabled();
  expect(screen.getByText(/Operator read view · fixed sample/)).toBeVisible();
  await act(() => fixture.router.navigate('/merchant/customers'));
  expect(
    await screen.findByRole('heading', { name: 'Workspace access required' }),
  ).toBeVisible();
});
it('denies merchant access to the operator customer layout', async () => {
  setup('/admin/merchant-dashboard/customers');
  expect(
    await screen.findByRole('heading', { name: 'Workspace access required' }),
  ).toBeVisible();
  expect(
    screen.queryByRole('heading', { name: 'Customer Management' }),
  ).not.toBeInTheDocument();
});
it('adds the missing change-plan state without making billing requests', async () => {
  const fixture = setup('/merchant');
  await screen.findByRole('heading', { name: 'Dashboard' });
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Subscription' }));
  const dialog = screen.getByRole('dialog', { name: 'Change plan' });
  expect(within(dialog).getByRole('radio', { name: 'Premium' })).toBeChecked();
  await user.click(
    within(dialog).getByRole('button', { name: 'Switch to Premium' }),
  );
  expect(
    screen.getByRole('dialog', { name: 'Plan selection' }),
  ).toHaveTextContent('your subscription has not changed');
  expect(
    fixture.requests.every((request) => request.path.startsWith('/auth/')),
  ).toBe(true);
});
