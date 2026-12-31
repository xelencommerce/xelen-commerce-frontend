import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import {
  fixtureUser,
  installAuthFixture,
  mountAuthRoute,
} from '@/test/auth-fixtures';

const cleanups: (() => void)[] = [];
afterEach(() => vi.unstubAllEnvs());
afterEach(() =>
  cleanups
    .splice(0)
    .reverse()
    .forEach((fn) => fn()),
);

async function setup(preview = false) {
  const fixture = installAuthFixture({
    authenticated: true,
    user: { ...fixtureUser, roles: ['SUPER_ADMIN'], memberships: [] },
  });
  const mounted = mountAuthRoute(
    '/admin/merchants' + (preview ? '?preview=add-merchant' : ''),
  );
  cleanups.push(fixture.restore, () => {
    mounted.unmount();
    mounted.router.dispose();
  });
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: 'Add Merchant' }));
  return { ...fixture, ...mounted, user };
}

it('does not enable design previews outside development builds', async () => {
  vi.stubEnv('DEV', false);
  await setup(true);
  expect(screen.queryByText(/Design preview/)).not.toBeInTheDocument();
  expect(screen.getByRole('dialog', { name: 'Add Merchant' })).toBeVisible();
});

async function business(user: ReturnType<typeof userEvent.setup>) {
  await user.type(
    screen.getByRole('textbox', { name: 'Business name' }),
    'Northwind Goods LLC',
  );
  await user.click(screen.getByRole('button', { name: 'Industry' }));
  await user.type(
    screen.getByRole('textbox', { name: 'Search industry' }),
    'Electronics',
  );
  await user.click(
    screen.getByRole('menuitemradio', { name: 'Electronics & Gadgets' }),
  );
  await user.click(screen.getByRole('button', { name: 'Country' }));
  await user.type(
    screen.getByRole('textbox', { name: 'Search country' }),
    'united',
  );
  await user.click(
    screen.getByRole('menuitemradio', { name: 'United Kingdom' }),
  );
  await user.click(screen.getByRole('button', { name: 'Continue' }));
}
async function contact(
  user: ReturnType<typeof userEvent.setup>,
  email = 'emma.wilson@northwindgoods.com',
) {
  await user.type(
    screen.getByRole('textbox', { name: 'Full name' }),
    'Emma Wilson',
  );
  await user.type(screen.getByRole('textbox', { name: 'Email' }), email);
  await user.type(
    screen.getByRole('textbox', { name: 'Phone number' }),
    '+44 7700 900456',
  );
}

it('keeps the three steps validated, preserves drafts on Back and closes only the open dropdown on Escape', async () => {
  const { user } = await setup();
  expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
  await user.click(screen.getByRole('button', { name: 'Industry' }));
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  expect(screen.getByRole('dialog', { name: 'Add Merchant' })).toBeVisible();
  await business(user);
  await user.type(screen.getByRole('textbox', { name: 'Email' }), 'invalid');
  await user.tab();
  expect(await screen.findByText('Enter a valid email address.')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
  await user.click(screen.getByRole('button', { name: 'Back' }));
  expect(screen.getByRole('textbox', { name: 'Business name' })).toHaveValue(
    'Northwind Goods LLC',
  );
  expect(screen.getByRole('button', { name: 'Country' })).toHaveTextContent(
    'United Kingdom',
  );
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Add Merchant' })).toHaveFocus();
});

it('renders the supplied duplicate-email state in the isolated design preview and clears it after correction', async () => {
  const { user } = await setup(true);
  await business(user);
  await contact(user, 'sarah@apexretail.com');
  await user.click(screen.getByRole('button', { name: 'Continue' }));
  expect(
    await screen.findByText('A merchant with this email already exists.'),
  ).toBeVisible();
  expect(screen.getByRole('textbox', { name: 'Email' })).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
  await user.clear(screen.getByRole('textbox', { name: 'Email' }));
  await user.type(
    screen.getByRole('textbox', { name: 'Email' }),
    'emma.wilson@northwindgoods.com',
  );
  await user.click(screen.getByRole('button', { name: 'Continue' }));
  expect(
    await screen.findByRole('group', { name: 'Subscription plan' }),
  ).toBeVisible();
  expect(
    screen.getByRole('button', { name: 'Send Invitation' }),
  ).toBeDisabled();
});

it('does not invent a delivery success or send business requests when the real gateway is unavailable', async () => {
  const { user, requests } = await setup();
  await business(user);
  await contact(user);
  await user.click(screen.getByRole('button', { name: 'Continue' }));
  await user.click(await screen.findByRole('radio', { name: /Pro/ }));
  await user.click(screen.getByRole('button', { name: 'Send Invitation' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Invitations are currently unavailable.',
  );
  expect(screen.queryByText(/Invitation sent to/)).not.toBeInTheDocument();
  expect(screen.getByText('1,196 total merchants')).toBeVisible();
  expect(requests.every((r) => r.path.startsWith('/auth/'))).toBe(true);
});

it('renders the complete isolated success, email and password previews without activating accounts or storing passwords', async () => {
  const { user, requests } = await setup(true);
  await business(user);
  await contact(user);
  await user.click(screen.getByRole('button', { name: 'Continue' }));
  await user.click(await screen.findByRole('radio', { name: /Pro/ }));
  await user.click(screen.getByRole('button', { name: 'Send Invitation' }));
  expect(await screen.findByRole('status')).toHaveTextContent(
    'Invitation sent to emma.wilson@northwindgoods.com.',
  );
  expect(screen.getByText('1,197 total merchants')).toBeVisible();
  const table = screen.getByRole('region', {
    name: 'Merchant management table',
  });
  expect(
    within(table).getByRole('button', { name: 'Northwind Goods LLC' }),
  ).toBeVisible();
  expect(screen.getByRole('note')).toHaveTextContent(
    'no accounts are created or emails sent',
  );
  await user.click(screen.getByRole('link', { name: 'Invitation email' }));
  expect(
    await screen.findByRole('heading', { name: 'You’re invited to Zellen' }),
  ).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Set Password' }));
  expect(
    screen.getByRole('heading', { name: 'Set your password' }),
  ).toBeVisible();
  expect(screen.getByRole('button', { name: 'Set Password' })).toBeDisabled();
  await user.type(
    screen.getByLabelText('Password', { exact: true }),
    'Example1!',
  );
  await user.type(
    screen.getByLabelText('Confirm password', { exact: true }),
    'Example1!',
  );
  await user.click(screen.getByRole('button', { name: 'Set Password' }));
  expect(screen.getByRole('status')).toHaveTextContent(
    'Account activation is unavailable in this design preview.',
  );
  expect(screen.getByLabelText('Password', { exact: true })).toHaveValue('');
  expect(requests.every((r) => r.path.startsWith('/auth/'))).toBe(true);
});

it('searches all business countries and phone countries by name or dialing code', async () => {
  const { user } = await setup();
  await user.click(screen.getByRole('button', { name: 'Country' }));
  await user.type(
    screen.getByRole('textbox', { name: 'Search country' }),
    'Pakistan',
  );
  await user.click(screen.getByRole('menuitemradio', { name: 'Pakistan' }));
  expect(screen.getByRole('button', { name: 'Country' })).toHaveTextContent(
    'Pakistan',
  );
  await business(user);
  await user.click(screen.getByRole('button', { name: 'Phone country' }));
  await user.type(
    screen.getByRole('textbox', { name: 'Search phone country' }),
    '+92',
  );
  await user.click(
    screen.getByRole('menuitemradio', { name: 'Pakistan (+92)' }),
  );
  expect(
    screen.getByRole('button', { name: 'Phone country' }),
  ).toHaveTextContent('PK');
  await user.type(
    screen.getByRole('textbox', { name: 'Full name' }),
    'Example Owner',
  );
  await user.type(
    screen.getByRole('textbox', { name: 'Email' }),
    'owner@example.test',
  );
  await user.type(
    screen.getByRole('textbox', { name: 'Phone number' }),
    '03001234567',
  );
  await user.click(screen.getByRole('button', { name: 'Continue' }));
  expect(await screen.findByRole('radio', { name: /Premium/ })).toBeVisible();
});
