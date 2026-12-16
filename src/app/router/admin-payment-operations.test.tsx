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
  path = '/admin/payments?tab=pending&sidebar=collapsed',
  admin = true,
) {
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
it('navigates all supported finance tabs with reference counts and preserved sidebar state', async () => {
  const fixture = setup('/admin/payments?sidebar=collapsed');
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: 'Pending' }));
  expect(
    await screen.findByRole('heading', { name: 'Pending Payments' }),
  ).toBeVisible();
  expect(screen.getByText('1h 05 min')).toBeVisible();
  expect(
    screen.getByRole('button', { name: 'Pending payments page 120' }),
  ).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Refunds' }));
  expect(await screen.findByRole('heading', { name: 'Refunds' })).toBeVisible();
  expect(screen.getByText('RFD-10234')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Chargebacks' }));
  expect(
    await screen.findByRole('heading', { name: 'Chargebacks' }),
  ).toBeVisible();
  expect(
    screen.getByRole('button', { name: 'Chargebacks page 24' }),
  ).toBeVisible();
  expect(fixture.router.state.location.search).toContain('sidebar=collapsed');
  expect(fixture.requests.every((row) => row.path.startsWith('/auth/'))).toBe(
    true,
  );
});
it('supports the supplied threshold options and applies disabled mode locally', async () => {
  const fixture = setup();
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('button', { name: 'Alert Threshold' }),
  );
  const dialog = screen.getByRole('dialog', {
    name: 'Configure Alert Threshold',
  });
  expect(dialog).toHaveTextContent('12 payments currently flagged');
  await user.click(
    within(dialog).getByRole('button', {
      name: 'Pending payment alert threshold',
    }),
  );
  expect(screen.getAllByRole('menuitemradio')).toHaveLength(7);
  await user.keyboard('{End}');
  expect(screen.getByRole('menuitemradio', { name: '1 hour' })).toHaveFocus();
  await user.keyboard('{Escape}');
  expect(dialog).toBeVisible();
  await user.click(
    within(dialog).getByRole('button', {
      name: 'Pending payment alert threshold',
    }),
  );
  await user.click(screen.getByRole('menuitemradio', { name: 'Disabled' }));
  await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));
  expect(screen.getByRole('status')).toHaveTextContent(
    'No payment monitoring or notifications',
  );
  expect(
    within(screen.getByRole('table')).queryByText('Flagged'),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Alert Threshold' }));
  expect(
    screen.getByRole('dialog', { name: 'Configure Alert Threshold' }),
  ).toHaveTextContent('0 payments currently flagged');
  expect(fixture.requests.every((row) => row.path.startsWith('/auth/'))).toBe(
    true,
  );
});
it('requires an explicit selected target when apply-all is unchecked, then scopes the preview override', async () => {
  setup();
  const user = userEvent.setup();
  const open = await screen.findByRole('button', { name: 'Alert Threshold' });
  await user.click(open);
  let dialog = screen.getByRole('dialog', {
    name: 'Configure Alert Threshold',
  });
  await user.click(
    within(dialog).getByRole('checkbox', { name: 'Apply for all payments' }),
  );
  await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Select pending payments',
  );
  await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  await user.click(screen.getByRole('checkbox', { name: 'Select TXN-88450' }));
  await user.click(open);
  dialog = screen.getByRole('dialog', { name: 'Configure Alert Threshold' });
  await user.click(
    within(dialog).getByRole('checkbox', { name: 'Apply for all payments' }),
  );
  await user.click(
    within(dialog).getByRole('button', {
      name: 'Pending payment alert threshold',
    }),
  );
  await user.click(screen.getByRole('menuitemradio', { name: 'Disabled' }));
  await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));
  expect(
    within(screen.getByRole('row', { name: /TXN-88450/ })).getByText('Pending'),
  ).toBeVisible();
  expect(
    within(screen.getByRole('row', { name: /TXN-88449/ })).getByText('Flagged'),
  ).toBeVisible();
});
it('flags samples, supports selection across pages and resets local changes after leaving finance', async () => {
  const fixture = setup();
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('button', { name: 'Actions for TXN-88453' }),
  );
  await user.click(screen.getByRole('menuitem', { name: 'Flag payment' }));
  expect(
    within(screen.getByRole('row', { name: /TXN-88453/ })).getByText('Flagged'),
  ).toBeVisible();
  await user.click(
    screen.getByRole('checkbox', { name: 'Select visible pending payments' }),
  );
  await user.click(
    screen.getByRole('button', { name: 'Next pending payments page' }),
  );
  await user.click(
    screen.getByRole('button', { name: 'Previous pending payments page' }),
  );
  expect(
    screen.getByRole('checkbox', { name: 'Select TXN-88453' }),
  ).toBeChecked();
  await act(() => fixture.router.navigate('/admin/merchants'));
  await screen.findByRole('heading', { name: 'Merchant Management' });
  await act(() => fixture.router.navigate('/admin/payments?tab=pending'));
  expect(
    await screen.findByRole('checkbox', { name: 'Select TXN-88453' }),
  ).not.toBeChecked();
  expect(
    within(screen.getByRole('row', { name: /TXN-88453/ })).getByText('Pending'),
  ).toBeVisible();
});
it('filters refunds by the supplied reason and supports nested keyboard dismissal', async () => {
  const fixture = setup('/admin/payments?tab=refunds&q=Nova');
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: 'Filters' }));
  const panel = screen.getByRole('dialog', { name: 'Filters' });
  await user.click(
    within(panel).getByRole('button', { name: 'Reason filter' }),
  );
  await user.click(
    screen.getByRole('menuitemcheckbox', { name: 'Service not provided' }),
  );
  await user.keyboard('{Escape}');
  expect(panel).toBeVisible();
  await user.click(within(panel).getByRole('button', { name: 'Apply' }));
  expect(screen.getByText('RFD-10231')).toBeVisible();
  expect(fixture.router.state.location.search).toContain('reasons=Service');
  await user.click(
    screen.getByRole('button', { name: 'Actions for RFD-10231' }),
  );
  expect(screen.getByRole('menuitem', { name: 'Export as PDF' })).toBeVisible();
  await user.click(screen.getByRole('menuitem', { name: 'Delete' }));
  const confirm = screen.getByRole('dialog', { name: 'Remove sample record?' });
  await user.click(
    within(confirm).getByRole('button', { name: 'Remove sample' }),
  );
  expect(
    screen.getByRole('heading', { name: 'No refunds found' }),
  ).toBeVisible();
});
it('applies resolution-date URL filters to chargebacks without fabricated resolved dates', async () => {
  setup(
    '/admin/payments?tab=chargebacks&resolvedFrom=2027-07-15&resolvedTo=2027-07-15',
  );
  expect(await screen.findByText('CB-30122')).toBeVisible();
  expect(screen.queryByText('CB-30124')).not.toBeInTheDocument();
  expect(screen.getByText('Won')).toBeVisible();
});
it.each(['pending', 'refunds', 'chargebacks'])(
  'blocks merchant-role access to %s',
  async (tab) => {
    setup('/admin/payments?tab=' + tab, false);
    expect(
      await screen.findByRole('heading', { name: 'Workspace access required' }),
    ).toBeVisible();
    expect(screen.queryByText('Sample data')).not.toBeInTheDocument();
  },
);
