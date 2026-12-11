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
function setup(path = '/admin/merchants/REF-MERCHANT-0001', admin = true) {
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
it('opens a reference profile from Merchant List and returns to the preserved URL without business requests', async () => {
  const fixture = setup('/admin/merchants?q=Apex&sidebar=collapsed');
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('button', { name: 'Apex Retail Solutions' }),
  );
  expect(
    await screen.findByRole('heading', { name: 'Merchant Details' }),
  ).toBeVisible();
  expect(
    screen.getByRole('link', { name: 'Merchant Management' }),
  ).toHaveAttribute('aria-current', 'page');
  expect(screen.getByText('42 Commerce Street, London, UK')).toBeVisible();
  expect(screen.getByText('Partially Verified')).toBeVisible();
  await user.click(screen.getByRole('link', { name: 'Back to merchants' }));
  expect(
    await screen.findByRole('searchbox', { name: 'Search merchants' }),
  ).toHaveValue('Apex');
  expect(fixture.router.state.location.search).toContain('sidebar=collapsed');
  expect(fixture.requests.every((item) => item.path.startsWith('/auth/'))).toBe(
    true,
  );
});
it('validates local verification overrides, supports nested menu Escape, and clears changes after leaving', async () => {
  const fixture = setup();
  await screen.findByRole('heading', { name: 'Merchant Details' });
  const user = userEvent.setup();
  const trigger = screen.getByRole('button', { name: 'Manual override' });
  await user.click(trigger);
  let dialog = screen.getByRole('dialog', { name: 'Manual Override' });
  await user.click(
    within(dialog).getByRole('button', { name: 'Apply override' }),
  );
  expect(await screen.findByRole('alert')).toHaveTextContent('Enter a reason');
  await user.click(
    within(dialog).getByRole('button', { name: 'New verification status' }),
  );
  expect(
    screen.getByRole('menuitemradio', { name: 'Fully Verified' }),
  ).toHaveAttribute('aria-checked', 'true');
  await user.keyboard('{Escape}');
  expect(dialog).toBeVisible();
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  await user.type(
    within(dialog).getByRole('textbox', { name: 'Justification note' }),
    'Sample review only',
  );
  await user.click(
    within(dialog).getByRole('button', { name: 'Apply override' }),
  );
  expect(screen.getByText('Fully Verified')).toBeVisible();
  expect(screen.getByRole('status')).toHaveTextContent('Sample change applied');
  await user.click(trigger);
  dialog = screen.getByRole('dialog', { name: 'Manual Override' });
  await user.keyboard('{Escape}');
  expect(dialog).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
  await act(() => fixture.router.navigate('/admin/merchants'));
  await screen.findByRole('heading', { name: 'Merchant Management' });
  await act(() =>
    fixture.router.navigate('/admin/merchants/REF-MERCHANT-0001'),
  );
  expect(await screen.findByText('Partially Verified')).toBeVisible();
  expect(fixture.requests.every((item) => item.path.startsWith('/auth/'))).toBe(
    true,
  );
});
it('opens documents and review history without downloading or changing real KYC records', async () => {
  setup();
  await screen.findByRole('heading', { name: 'Merchant Details' });
  const user = userEvent.setup();
  await user.click(
    screen.getByRole('button', {
      name: 'Actions for Certificate of Incorporation',
    }),
  );
  await user.click(screen.getByRole('menuitem', { name: 'Review history' }));
  expect(
    screen.getByRole('dialog', { name: 'Review History' }),
  ).toHaveTextContent('Resubmission requested: Proof of Address');
  await user.keyboard('{Escape}');
  await user.click(
    screen.getByRole('button', {
      name: 'Actions for Certificate of Incorporation',
    }),
  );
  await user.click(screen.getByRole('menuitem', { name: 'Open document' }));
  const dialog = screen.getByRole('dialog', { name: 'Document Details' });
  expect(dialog).toHaveTextContent('not an actual certificate');
  await user.click(within(dialog).getByRole('button', { name: 'Reject' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Add a note');
  await user.type(
    within(dialog).getByRole('textbox', { name: 'Note for the merchant' }),
    'Sample rejection',
  );
  await user.click(within(dialog).getByRole('button', { name: 'Reject' }));
  expect(screen.getByRole('status')).toHaveTextContent(
    'No KYC decision or notification was sent',
  );
});
it('supports local plan changes, channel reason selection and risk flags with actual account attribution', async () => {
  const fixture = setup();
  await screen.findByRole('heading', { name: 'Merchant Details' });
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Change Plan' }));
  let dialog = screen.getByRole('dialog', { name: 'Manual Plan Override' });
  await user.click(within(dialog).getByRole('radio', { name: /Basic/ }));
  await user.type(
    within(dialog).getByRole('textbox', { name: /Override reason/ }),
    'Sample plan only',
  );
  await user.click(
    within(dialog).getByRole('button', { name: 'Apply override' }),
  );
  expect(screen.getByRole('heading', { name: 'Basic' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Disconnect WhatsApp' }));
  dialog = screen.getByRole('dialog', { name: 'Disconnect Channel' });
  await user.click(
    within(dialog).getByRole('button', { name: 'Disconnect reason' }),
  );
  await user.click(
    screen.getByRole('menuitemradio', { name: 'Merchant request' }),
  );
  await user.type(
    within(dialog).getByRole('textbox', { name: /Additional notes/ }),
    'Sample disconnection',
  );
  await user.click(
    within(dialog).getByRole('button', { name: 'Disconnect channel' }),
  );
  expect(
    screen.getByRole('button', { name: 'Connect WhatsApp' }),
  ).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Flag risk' }));
  dialog = screen.getByRole('dialog', { name: 'Flag Risk' });
  expect(
    within(dialog).getByRole('textbox', { name: 'Flagged by' }),
  ).toHaveValue('merchant@example.test · Super Admin');
  await user.click(within(dialog).getByRole('radio', { name: 'High' }));
  await user.type(
    within(dialog).getByRole('textbox', { name: /Flag note/ }),
    'Sample risk review',
  );
  await user.click(
    within(dialog).getByRole('button', { name: 'Apply risk flag' }),
  );
  expect(screen.getByText('Sample flag: High')).toBeVisible();
  expect(fixture.requests.every((item) => item.path.startsWith('/auth/'))).toBe(
    true,
  );
});
it('uses URL-backed chat tabs, retains local drafts across tabs and never claims messages were sent', async () => {
  const fixture = setup();
  await screen.findByRole('heading', { name: 'Merchant Details' });
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Chat' }));
  expect(fixture.router.state.location.search).toContain('tab=chat');
  const reply = screen.getByRole('textbox', { name: 'Reply' });
  expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
  await user.type(reply, 'A sample draft');
  await user.click(screen.getByRole('button', { name: 'Internal Notes' }));
  expect(fixture.router.state.location.search).toContain('conversation=notes');
  await user.type(
    screen.getByRole('textbox', { name: 'Internal note' }),
    'Internal sample',
  );
  await user.click(screen.getByRole('button', { name: 'Add note' }));
  expect(screen.getByRole('status')).toHaveTextContent('Nothing was saved');
  await user.click(screen.getByRole('button', { name: 'Messages' }));
  expect(screen.getByRole('textbox', { name: 'Reply' })).toHaveValue(
    'A sample draft',
  );
  await user.click(screen.getByRole('button', { name: 'Send' }));
  expect(screen.getByRole('status')).toHaveTextContent('No message was sent');
  await act(() => fixture.router.navigate(-1));
  expect(
    await screen.findByRole('textbox', { name: 'Internal note' }),
  ).toBeVisible();
});
it('paginates and sorts actual sample ticket rows', async () => {
  setup();
  await screen.findByRole('heading', { name: 'Merchant Details' });
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Next support page' }));
  expect(screen.getByText('Sample support ticket 1')).toBeVisible();
  await user.selectOptions(
    screen.getByRole('combobox', { name: 'Support history page size' }),
    '25',
  );
  expect(screen.getAllByRole('row', { name: /Select #/ })).toHaveLength(23);
  expect(
    screen.getByRole('button', { name: 'Next support page' }),
  ).toBeDisabled();
  await user.click(screen.getByRole('button', { name: 'Opened' }));
  expect(screen.getByRole('columnheader', { name: 'Opened' })).toHaveAttribute(
    'aria-sort',
    'ascending',
  );
});
it('does not reuse Apex private-looking sample details for unrelated or unknown merchant IDs', async () => {
  const fixture = setup('/admin/merchants/REF-MERCHANT-0002');
  expect(
    await screen.findByRole('heading', { name: 'GlobalTech Inc.' }),
  ).toBeVisible();
  expect(
    screen.queryByText('42 Commerce Street, London, UK'),
  ).not.toBeInTheDocument();
  await act(() => fixture.router.navigate('/admin/merchants/unknown'));
  expect(
    await screen.findByRole('heading', { name: 'Merchant not found' }),
  ).toBeVisible();
});
it('rejects merchant-role access before displaying profile details', async () => {
  setup('/admin/merchants/REF-MERCHANT-0001', false);
  expect(
    await screen.findByRole('heading', { name: 'Workspace access required' }),
  ).toBeVisible();
  expect(screen.queryByText('sarah@apexretail.com')).not.toBeInTheDocument();
});
it('does not allow a recovery-only Super Admin session to read merchant profiles', async () => {
  const fixture = installAuthFixture({
    authenticated: true,
    user: {
      ...fixtureUser,
      roles: ['SUPER_ADMIN'],
      memberships: [],
      mfaMethod: 'RECOVERY',
    },
  });
  const mounted = mountAuthRoute('/admin/merchants/REF-MERCHANT-0001');
  cleanup.push(fixture.restore, () => {
    mounted.unmount();
    mounted.router.dispose();
  });
  expect(
    await screen.findByRole('heading', { name: 'Workspace access required' }),
  ).toBeVisible();
  expect(
    screen.queryByRole('heading', { name: 'Merchant Details' }),
  ).not.toBeInTheDocument();
});
