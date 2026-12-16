import { act, fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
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
  vi.restoreAllMocks();
});
function setup(
  path = '/admin/payments?tab=risk&sidebar=collapsed',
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
it('navigates failed, risk and reporting tabs without business API requests', async () => {
  const fixture = setup();
  const user = userEvent.setup();
  await screen.findByRole('heading', { name: 'Risk flags' });
  await user.click(screen.getByRole('button', { name: 'Failed' }));
  await screen.findByRole('heading', { name: 'Failed payments' });
  expect(screen.getByText('TXN-78341')).toBeVisible();
  expect(
    screen.getByRole('button', { name: 'Failed payments page 16' }),
  ).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Reporting' }));
  await screen.findByRole('heading', { name: 'Reports' });
  expect(fixture.router.state.location.search).toContain('sidebar=collapsed');
  expect(fixture.requests.every((row) => row.path.startsWith('/auth/'))).toBe(
    true,
  );
});
it('requires confirmation for local retry changes and opens the correct failed transaction', async () => {
  const fixture = setup('/admin/payments?tab=failed&sidebar=collapsed');
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('button', { name: 'Actions for TXN-78341' }),
  );
  await user.click(screen.getByRole('menuitem', { name: 'Cancel retry' }));
  const dialog = screen.getByRole('dialog', { name: 'Cancel retry' });
  expect(dialog).toHaveTextContent('No payment will be attempted');
  await user.click(
    within(dialog).getByRole('button', { name: 'Cancel retry' }),
  );
  expect(
    within(screen.getByRole('row', { name: /TXN-78341/ })).getByText(
      'No retry',
    ),
  ).toBeVisible();
  await user.click(
    screen.getByRole('button', { name: 'Actions for TXN-78341' }),
  );
  await user.click(
    screen.getByRole('menuitem', { name: 'View transaction details' }),
  );
  await screen.findByRole('heading', { name: 'Transaction TXN-78341' });
  expect(screen.getByText('Sarah Mitchell')).toBeVisible();
  await user.click(
    screen.getByRole('link', { name: 'Back to failed payments' }),
  );
  await screen.findByRole('heading', { name: 'Failed payments' });
  expect(fixture.router.state.location.search).toContain('tab=failed');
});
it('filters failed payments by customer and failure reason using draft controls', async () => {
  const fixture = setup('/admin/payments?tab=failed');
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: 'Filters' }));
  await user.click(screen.getByRole('button', { name: 'Customer filter' }));
  await user.click(
    screen.getByRole('menuitemcheckbox', { name: 'Sarah Mitchell' }),
  );
  await user.keyboard('{Escape}');
  await user.click(screen.getByRole('button', { name: 'Reason filter' }));
  await user.click(
    screen.getByRole('menuitemcheckbox', { name: 'Insufficient funds' }),
  );
  await user.keyboard('{Escape}');
  await user.click(screen.getByRole('button', { name: 'Apply' }));
  expect(screen.getByText('TXN-78341')).toBeVisible();
  expect(screen.queryByText('TXN-78340')).not.toBeInTheDocument();
  expect(fixture.router.state.location.search).toContain('customers=Sarah');
});
it('opens exact risk details, validates dismissal, updates only local state and preserves back navigation', async () => {
  const fixture = setup();
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('button', { name: 'Actions for FLG-9021' }),
  );
  await user.click(screen.getByRole('menuitem', { name: 'View flag details' }));
  await screen.findByRole('heading', { name: 'Flag FLG-9021' });
  expect(screen.getByText('72 / 100')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Dismiss flag' }));
  const dialog = screen.getByRole('dialog', { name: 'Dismiss flag' });
  await user.click(
    within(dialog).getByRole('button', { name: 'Dismiss flag' }),
  );
  expect(screen.getByRole('alert')).toHaveTextContent('Enter a reason');
  await user.type(
    screen.getByRole('textbox', { name: 'Reason for dismissal' }),
    'Reviewed sample discrepancy',
  );
  await user.click(
    within(dialog).getByRole('button', { name: 'Dismiss flag' }),
  );
  expect(screen.getByRole('button', { name: 'Dismiss flag' })).toBeDisabled();
  expect(screen.getByText('Reviewed sample discrepancy')).toBeVisible();
  await user.click(
    screen.getByRole('link', { name: 'Back to risk monitoring' }),
  );
  await screen.findByRole('heading', { name: 'Risk flags' });
  expect(
    within(screen.getByRole('row', { name: /FLG-9021/ })).getByText(
      'Dismissed',
    ),
  ).toBeVisible();
  expect(fixture.requests.every((row) => row.path.startsWith('/auth/'))).toBe(
    true,
  );
});
it('combines risk severity and type filters and handles empty results', async () => {
  setup();
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: 'Filters' }));
  await user.click(screen.getByRole('button', { name: 'Severity filter' }));
  await user.click(screen.getByRole('menuitemcheckbox', { name: 'Critical' }));
  await user.keyboard('{Escape}');
  await user.click(screen.getByRole('button', { name: 'Flag type filter' }));
  await user.click(
    screen.getByRole('menuitemcheckbox', { name: 'High refund rate' }),
  );
  await user.keyboard('{Escape}');
  await user.click(screen.getByRole('button', { name: 'Apply' }));
  expect(screen.getByText('FLG-9021')).toBeVisible();
  expect(screen.queryByText('FLG-9022')).not.toBeInTheDocument();
  await user.type(
    screen.getByRole('searchbox', { name: 'Search active flags' }),
    'not-present',
  );
  expect(
    screen.getByRole('heading', { name: 'No risk flags found' }),
  ).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Clear filters' }));
  expect(screen.getByText('FLG-9022')).toBeVisible();
});
it('does not borrow Apex data for unrelated or unknown risk identifiers', async () => {
  const fixture = setup('/admin/payments?tab=risk&flag=FLG-9022');
  await screen.findByRole('heading', { name: 'Flag FLG-9022' });
  expect(screen.queryByText('72 / 100')).not.toBeInTheDocument();
  expect(
    screen.getByText(
      'No linked transaction references were supplied for this sample.',
    ),
  ).toBeVisible();
  await act(() =>
    fixture.router.navigate('/admin/payments?tab=risk&flag=unknown'),
  );
  expect(
    await screen.findByRole('heading', { name: 'Flag not found' }),
  ).toBeVisible();
});
it('keeps report figures fixed when dates change and validates the local export form', async () => {
  const fixture = setup('/admin/payments?tab=reporting&report=daily');
  const user = userEvent.setup();
  await screen.findByRole('heading', { name: 'Daily report' });
  fireEvent.change(screen.getByLabelText('Daily report date'), {
    target: { value: '2027-07-16' },
  });
  vi.spyOn(window, 'print').mockImplementation(() => {});
  expect(screen.getByText('12,847')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Export report' }));
  const dialog = screen.getByRole('dialog', { name: 'Generate daily report' });
  expect(
    within(dialog).getByRole('button', { name: 'Generate report' }),
  ).toBeDisabled();
  await user.type(
    within(dialog).getByRole('textbox', { name: 'Send to email' }),
    'admin@example.test',
  );
  expect(
    within(dialog).getByRole('button', { name: 'Generate report' }),
  ).toBeEnabled();
  await user.click(
    within(dialog).getByRole('button', { name: 'Generate report' }),
  );
  expect(await screen.findByRole('status')).toHaveTextContent(
    'No email was sent',
  );
  expect(fixture.requests.every((row) => row.path.startsWith('/auth/'))).toBe(
    true,
  );
});
it('keeps merchant users out of risk and reporting workspaces', async () => {
  setup('/admin/payments?tab=risk&flag=FLG-9021', false);
  expect(
    await screen.findByRole('heading', { name: 'Workspace access required' }),
  ).toBeVisible();
  expect(screen.queryByText('72 / 100')).not.toBeInTheDocument();
});
