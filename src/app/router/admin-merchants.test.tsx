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
function setup(path = '/admin/merchants', admin = true) {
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
it('opens Merchant Management from the protected dashboard with exact reference rows and no business requests', async () => {
  const fixture = setup('/admin');
  await screen.findByRole('heading', { name: 'Master dashboard' });
  const user = userEvent.setup();
  await user.click(screen.getByRole('link', { name: 'Merchant Management' }));
  await screen.findByRole('heading', { name: 'Merchant Management' });
  expect(
    screen.getByRole('link', { name: 'Merchant Management' }),
  ).toHaveAttribute('aria-current', 'page');
  expect(screen.getByText('1,196 total merchants')).toBeVisible();
  expect(
    screen.getByRole('button', { name: 'Apex Retail Solutions' }),
  ).toBeVisible();
  await user.type(
    screen.getByRole('searchbox', { name: 'Search merchants' }),
    'GlobalTech',
  );
  expect(screen.queryByText('Apex Retail Solutions')).not.toBeInTheDocument();
  expect(screen.getByText('GlobalTech Inc.')).toBeVisible();
  expect(fixture.router.state.location.search).toContain('q=GlobalTech');
  expect(
    fixture.requests.every((request) => request.path.startsWith('/auth/')),
  ).toBe(true);
});
it('keeps selection across pages, adds only local review flags, and resets drafts after leaving', async () => {
  const fixture = setup();
  await screen.findByText('Apex Retail Solutions');
  const user = userEvent.setup();
  await user.click(
    screen.getByRole('checkbox', { name: 'Select Apex Retail Solutions' }),
  );
  await user.click(
    screen.getByRole('button', { name: 'Next merchant list page' }),
  );
  await user.click(
    screen.getByRole('checkbox', { name: 'Select Sample merchant 0011' }),
  );
  await user.click(
    screen.getByRole('button', { name: 'Merchant list page 1' }),
  );
  expect(screen.getByText('2 selected')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Flag for Review' }));
  const dialog = screen.getByRole('dialog', { name: 'Flag for Review' });
  expect(dialog).toHaveTextContent('No real merchant');
  await user.click(
    within(dialog).getByRole('button', { name: 'Flag for Review' }),
  );
  expect(screen.getByRole('status')).toHaveTextContent(
    '2 sample merchants flagged',
  );
  expect(
    screen.getByRole('row', { name: /Select Apex Retail Solutions/ }),
  ).toHaveTextContent('Verified');
  await act(() => fixture.router.navigate('/admin'));
  await screen.findByRole('heading', { name: 'Master dashboard' });
  await user.click(screen.getByRole('link', { name: 'Merchant Management' }));
  expect(await screen.findByText('0 selected')).toBeVisible();
  expect(screen.queryByLabelText('Sample review flag')).not.toBeInTheDocument();
  expect(
    fixture.requests.every((request) => request.path.startsWith('/auth/')),
  ).toBe(true);
});
it('supports nested filter keyboard menus, cancellation, applied chips and empty results', async () => {
  setup();
  await screen.findByText('Apex Retail Solutions');
  const user = userEvent.setup();
  const trigger = screen.getByRole('button', { name: 'Filters' });
  await user.click(trigger);
  let dialog = screen.getByRole('dialog', { name: 'Filters' });
  await user.click(
    within(dialog).getByRole('button', {
      name: 'Verification Status',
    }),
  );
  await user.click(screen.getByRole('menuitemcheckbox', { name: 'Suspended' }));
  await user.keyboard('{Escape}');
  expect(dialog).toBeVisible();
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  await user.click(trigger);
  dialog = screen.getByRole('dialog', { name: 'Filters' });
  await user.click(
    within(dialog).getByRole('button', {
      name: 'Verification Status',
    }),
  );
  expect(
    screen.getByRole('menuitemcheckbox', { name: 'Suspended' }),
  ).toHaveAttribute('aria-checked', 'true');
  await user.keyboard('{Escape}');
  await user.click(within(dialog).getByRole('button', { name: 'Apply' }));
  expect(
    screen.getByRole('button', {
      name: 'Remove Connected channels (4) filter',
    }),
  ).toBeVisible();
  expect(screen.getByRole('button', { name: 'Filters' })).toHaveFocus();
  await user.type(
    screen.getByRole('searchbox', { name: 'Search merchants' }),
    'no-matching-record',
  );
  expect(
    screen.getByRole('heading', { name: 'No merchants found' }),
  ).toBeVisible();
  await user.click(
    screen.getByRole('button', { name: 'Clear search and filters' }),
  );
  expect(screen.getByText('Apex Retail Solutions')).toBeVisible();
});
it('opens the Add Merchant form and preserves the approved Merchant Profile navigation', async () => {
  const fixture = setup();
  await screen.findByText('Apex Retail Solutions');
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Add Merchant' }));
  expect(
    screen.getByRole('dialog', { name: 'Add Merchant' }),
  ).toHaveTextContent('Business details');
  expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
  await user.keyboard('{Escape}');
  await user.click(
    screen.getByRole('button', { name: 'Apex Retail Solutions' }),
  );
  expect(
    await screen.findByRole('heading', { name: 'Merchant Details' }),
  ).toBeVisible();
  expect(
    screen.getByRole('heading', { name: 'Apex Retail Solutions' }),
  ).toBeVisible();
  expect(fixture.router.state.location.pathname).toBe(
    '/admin/merchants/REF-MERCHANT-0001',
  );
  expect(
    fixture.requests.every((request) => request.path.startsWith('/auth/')),
  ).toBe(true);
});
it('denies Merchant accounts access to Merchant Management', async () => {
  setup('/admin/merchants', false);
  expect(
    await screen.findByRole('heading', { name: 'Workspace access required' }),
  ).toBeVisible();
  expect(
    screen.queryByRole('heading', { name: 'Merchant Management' }),
  ).not.toBeInTheDocument();
});
