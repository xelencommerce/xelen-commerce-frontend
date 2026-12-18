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
  path = '/admin/payments',
  mfa: 'TOTP' | 'RECOVERY' | 'merchant' = 'TOTP',
) {
  const fixture = installAuthFixture({
    authenticated: true,
    user:
      mfa === 'merchant'
        ? fixtureUser
        : {
            ...fixtureUser,
            roles: ['SUPER_ADMIN'],
            memberships: [],
            mfaMethod: mfa,
          },
  });
  const mounted = mountAuthRoute(path);
  cleanup.push(fixture.restore, () => {
    mounted.unmount();
    mounted.router.dispose();
  });
  return { ...fixture, ...mounted };
}
it('links the sidebar to guarded ledger and settlement views without business requests', async () => {
  const fixture = setup('/admin');
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('link', { name: 'Payments & Finances' }),
  );
  expect(
    await screen.findByRole('heading', { name: 'All Transactions' }),
  ).toBeVisible();
  expect(screen.getByText('TXN-89453')).toBeVisible();
  expect(
    screen.getByRole('link', { name: 'Payments & Finances' }),
  ).toHaveAttribute('aria-current', 'page');
  await user.click(screen.getByRole('button', { name: 'Settlements' }));
  expect(
    await screen.findByRole('heading', { name: 'All Settlements' }),
  ).toBeVisible();
  expect(fixture.router.state.location.search).toContain('tab=settlements');
  expect(screen.getByText('$4,388.92')).toBeVisible();
  expect(fixture.requests.every((item) => item.path.startsWith('/auth/'))).toBe(
    true,
  );
});
it('applies search, sorting and actual pagination counts while retaining independent sidebar state', async () => {
  const fixture = setup('/admin/payments?sidebar=collapsed');
  const user = userEvent.setup();
  await screen.findByRole('heading', { name: 'All Transactions' });
  expect(
    screen.getByRole('button', { name: 'Transactions page 120' }),
  ).toBeVisible();
  await user.click(
    screen.getByRole('button', { name: 'Next transactions page' }),
  );
  expect(screen.getByText('Sample merchant 11')).toBeVisible();
  await user.type(
    screen.getByRole('searchbox', { name: 'Search transactions' }),
    'Apex',
  );
  expect(screen.getByText('TXN-89453')).toBeVisible();
  expect(screen.queryByText('Sample merchant 11')).not.toBeInTheDocument();
  expect(fixture.router.state.location.search).toContain('sidebar=collapsed');
  expect(fixture.router.state.location.search).not.toContain('page=');
  await user.click(screen.getByRole('button', { name: 'Amount' }));
  expect(screen.getByRole('columnheader', { name: 'Amount' })).toHaveAttribute(
    'aria-sort',
    'ascending',
  );
});
it('keeps filter edits in a draft, handles nested Escape and validates amount bounds', async () => {
  const fixture = setup();
  const user = userEvent.setup();
  const trigger = await screen.findByRole('button', {
    name: 'Filters',
  });
  await user.click(trigger);
  let panel = screen.getByRole('dialog', { name: 'Filters' });
  await user.click(
    within(panel).getByRole('button', { name: 'Status filter' }),
  );
  await user.click(screen.getByRole('menuitemcheckbox', { name: 'Completed' }));
  await user.keyboard('{Escape}');
  expect(panel).toBeVisible();
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  await user.click(within(panel).getByRole('button', { name: 'Cancel' }));
  expect(fixture.router.state.location.search).not.toContain('statuses');
  expect(trigger).toHaveFocus();
  await user.click(trigger);
  panel = screen.getByRole('dialog', { name: 'Filters' });
  await user.type(
    within(panel).getByRole('textbox', { name: 'Minimum amount' }),
    '999',
  );
  await user.type(
    within(panel).getByRole('textbox', { name: 'Maximum amount' }),
    '10',
  );
  await user.click(within(panel).getByRole('button', { name: 'Apply' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'minimum must not exceed',
  );
  await user.clear(
    within(panel).getByRole('textbox', { name: 'Minimum amount' }),
  );
  await user.clear(
    within(panel).getByRole('textbox', { name: 'Maximum amount' }),
  );
  await user.click(
    within(panel).getByRole('button', { name: 'Status filter' }),
  );
  await user.click(screen.getByRole('menuitemcheckbox', { name: 'Failed' }));
  await user.keyboard('{Escape}');
  await user.click(within(panel).getByRole('button', { name: 'Apply' }));
  expect(fixture.router.state.location.search).toContain('statuses=Failed');
  const table = screen.getByRole('table');
  expect(within(table).getByText('TXN-89459')).toBeVisible();
  expect(within(table).queryByText('TXN-89453')).not.toBeInTheDocument();
  await user.click(
    screen.getByRole('button', { name: 'Remove Status (1) filter' }),
  );
  expect(screen.getByText('TXN-89453')).toBeVisible();
});
it('opens the supplied transaction detail and returns to preserved ledger filters', async () => {
  const fixture = setup('/admin/payments?q=Apex&sidebar=collapsed');
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('button', { name: 'Actions for TXN-89453' }),
  );
  await user.click(screen.getByRole('menuitem', { name: 'View details' }));
  expect(
    await screen.findByRole('heading', { name: 'Transaction TXN-89453' }),
  ).toBeVisible();
  expect(screen.getByText('$332.08')).toBeVisible();
  expect(screen.getByText('Credit card (Visa •••• 4242)')).toBeVisible();
  expect(screen.getByText('REF-APX-89460-2027')).toBeVisible();
  await user.click(screen.getByRole('link', { name: 'Back to ledger' }));
  expect(
    await screen.findByRole('searchbox', { name: 'Search transactions' }),
  ).toHaveValue('Apex');
  expect(fixture.requests.every((item) => item.path.startsWith('/auth/'))).toBe(
    true,
  );
});
it('does not invent Apex detail information for other or unknown transactions', async () => {
  const fixture = setup('/admin/payments/transactions/TXN-89461');
  await screen.findByRole('heading', { name: 'Transaction TXN-89461' });
  expect(screen.getByText('Giant Supply Co.')).toBeVisible();
  expect(screen.queryByText('emma.wilson@email.com')).not.toBeInTheDocument();
  expect(screen.queryByText('#ORD-8842')).not.toBeInTheDocument();
  await act(() =>
    fixture.router.navigate('/admin/payments/transactions/unknown'),
  );
  expect(
    await screen.findByRole('heading', { name: 'Transaction not found' }),
  ).toBeVisible();
});
it('validates the refund preview, traps focus, paginates items and never changes financial status', async () => {
  const fixture = setup(
    '/admin/payments/settlements/STL-88453?sidebar=collapsed',
  );
  const user = userEvent.setup();
  await screen.findByRole('heading', { name: 'Settlement STL-88453' });
  expect(screen.getByText('First National Bank')).toBeVisible();
  expect(screen.getByText('****4821')).toBeVisible();
  await user.click(
    screen.getByRole('button', { name: 'Next itemised transactions page' }),
  );
  expect(screen.getByText('Sample settlement customer 1')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Request Refund' }));
  const dialog = screen.getByRole('dialog', { name: 'Request Refund' });
  await user.click(
    within(dialog).getByRole('button', { name: 'Request refund' }),
  );
  expect(
    await within(dialog).findByText('Select an itemised transaction.'),
  ).toBeVisible();
  expect(within(dialog).getByText('Select a refund reason.')).toBeVisible();
  await user.click(
    within(dialog).getByRole('button', { name: 'Itemised transaction' }),
  );
  await user.click(screen.getByRole('menuitemradio', { name: /TXN-89481/ }));
  await user.click(
    within(dialog).getByRole('button', { name: 'Refund reason' }),
  );
  await user.click(
    screen.getByRole('menuitemradio', { name: 'Item not as described' }),
  );
  await user.click(
    within(dialog).getByRole('button', { name: 'Request refund' }),
  );
  expect(
    screen.queryByRole('dialog', { name: 'Request Refund' }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent(
    'Nothing was submitted or refunded',
  );
  expect(screen.getByText('Deposited')).toBeVisible();
  expect(fixture.requests.every((item) => item.path.startsWith('/auth/'))).toBe(
    true,
  );
});
it('confirms local sample removal and restores the immutable fixture when leaving the module', async () => {
  const fixture = setup();
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('button', { name: 'Actions for TXN-89462' }),
  );
  await user.click(screen.getByRole('menuitem', { name: 'Delete' }));
  const dialog = screen.getByRole('dialog', { name: 'Remove sample record?' });
  expect(dialog).toHaveTextContent(
    'No transaction, settlement, refund, chargeback or database record will be deleted',
  );
  await user.click(
    within(dialog).getByRole('button', { name: 'Remove sample' }),
  );
  expect(screen.queryByText('TXN-89462')).not.toBeInTheDocument();
  await act(() => fixture.router.navigate('/admin/merchants'));
  await screen.findByRole('heading', { name: 'Merchant Management' });
  await act(() => fixture.router.navigate('/admin/payments'));
  expect(await screen.findByText('TXN-89462')).toBeVisible();
});
it('opens approved weekly reporting and returns to the shared catalogue', async () => {
  setup();
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: 'Reporting' }));
  await screen.findByRole('heading', { name: 'Reports' });
  await user.click(screen.getByRole('button', { name: /Weekly report/ }));
  expect(
    await screen.findByRole('heading', { name: 'Weekly report' }),
  ).toBeVisible();
  expect(
    screen.getByRole('region', { name: 'Revenue by merchant table' }),
  ).toBeVisible();
  await user.click(screen.getByRole('link', { name: 'Back to reporting' }));
  expect(screen.getByRole('heading', { name: 'Reports' })).toBeVisible();
});
it.each(['merchant', 'RECOVERY'] as const)(
  'rejects %s access before rendering finance data',
  async (mfa) => {
    setup('/admin/payments', mfa);
    expect(
      await screen.findByRole('heading', { name: 'Workspace access required' }),
    ).toBeVisible();
    expect(screen.queryByText('TXN-89453')).not.toBeInTheDocument();
  },
);

it.each([
  ['weekly', 'Weekly report', 'Revenue by merchant table'],
  ['monthly', 'Monthly report', 'Merchant profitability ranking table'],
  ['settlement', 'Settlement report', 'Settlement history table'],
  [
    'profitability',
    'Merchant profitability report',
    'Merchant profitability table',
  ],
])(
  'opens the %s source report and validates its export without business requests',
  async (kind, title, table) => {
    const fixture = setup('/admin/payments?tab=reporting&report=' + kind);
    const user = userEvent.setup();
    await screen.findByRole('heading', { name: title });
    expect(screen.getByRole('region', { name: table })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Export report' }));
    const dialog = screen.getByRole('dialog', {
      name: 'Generate ' + kind + ' report',
    });
    expect(
      within(dialog).getByRole('button', { name: 'Generate report' }),
    ).toBeDisabled();
    await user.type(
      within(dialog).getByRole('textbox', { name: 'Send to email' }),
      'operator@example.test',
    );
    expect(
      within(dialog).getByRole('button', { name: 'Generate report' }),
    ).toBeEnabled();
    expect(dialog).toHaveTextContent('No email is sent or saved');
    if (kind === 'profitability')
      expect(
        within(dialog).getByRole('checkbox', { name: 'Net payable' }),
      ).not.toBeChecked();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(
      fixture.requests.every((item) => item.path.startsWith('/auth/')),
    ).toBe(true);
  },
);
it('keeps the weekly report tables independently paginated and restores browser history', async () => {
  const fixture = setup('/admin/payments?tab=reporting&report=weekly');
  const user = userEvent.setup();
  await screen.findByRole('heading', { name: 'Weekly report' });
  await user.click(
    screen.getByRole('button', { name: 'Next revenue by merchant page' }),
  );
  expect(
    screen.getByRole('region', { name: 'Revenue by merchant table' }),
  ).toHaveTextContent('Sample report merchant');
  expect(
    screen.getByRole('region', { name: 'Top-performing merchants table' }),
  ).toHaveTextContent('Apex Retail Solutions');
  await act(() => fixture.router.navigate(-1));
  expect(
    screen.getByRole('region', { name: 'Revenue by merchant table' }),
  ).toHaveTextContent('Apex Retail Solutions');
});
