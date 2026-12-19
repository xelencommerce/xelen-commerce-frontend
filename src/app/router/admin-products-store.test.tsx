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
  path = '/admin/products-store',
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
  return { ...fixture, ...mounted };
}
it('opens the protected Products & Store sidebar and all supplied list tabs without business APIs', async () => {
  const fixture = setup('/admin');
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('link', { name: 'Products & Store' }),
  );
  expect(
    await screen.findByRole('heading', { name: 'Product Catalogue' }),
  ).toBeVisible();
  for (const [label, title] of [
    ['Inventory', 'Inventory Management'],
    ['Orders', 'Order History'],
    ['Returns', 'Return Requests'],
  ] as const) {
    await user.click(screen.getByRole('button', { name: label }));
    expect(await screen.findByRole('heading', { name: title })).toBeVisible();
  }
  expect(fixture.requests.every((item) => item.path.startsWith('/auth/'))).toBe(
    true,
  );
});
it('opens the selected product and restores catalogue query state through Back', async () => {
  setup('/admin/products-store?q=Wireless&sidebar=collapsed');
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('button', {
      name: 'Wireless Bluetooth Headphones',
    }),
  );
  expect(
    await screen.findByRole('heading', { name: 'Product Details' }),
  ).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Folded headphones' }));
  expect(
    screen.getByRole('button', { name: 'Folded headphones' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await user.click(screen.getByRole('link', { name: 'Back to products' }));
  expect(
    await screen.findByRole('searchbox', { name: 'Search products' }),
  ).toHaveValue('Wireless');
});
it('validates and calculates a local stock adjustment and retains it in the inventory list', async () => {
  setup('/admin/products-store/inventory/WBH-001');
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('button', { name: 'Adjust Amount' }),
  );
  const dialog = screen.getByRole('dialog', { name: 'Adjust Amount' });
  expect(
    within(dialog).getByRole('button', { name: 'Adjust Amount' }),
  ).toBeDisabled();
  await user.type(within(dialog).getByLabelText('New current stock'), '340');
  await user.type(within(dialog).getByLabelText('New reserved stock'), '341');
  await user.type(
    within(dialog).getByLabelText('Reason for adjustment *'),
    'New delivery',
  );
  expect(
    within(dialog).getByRole('button', { name: 'Adjust Amount' }),
  ).toBeDisabled();
  await user.clear(within(dialog).getByLabelText('New reserved stock'));
  await user.type(within(dialog).getByLabelText('New reserved stock'), '241');
  expect(within(dialog).getByLabelText('Available stock')).toHaveValue('99');
  await user.click(
    within(dialog).getByRole('button', { name: 'Adjust Amount' }),
  );
  expect(screen.getByRole('status')).toHaveTextContent(
    'No warehouse inventory',
  );
  await user.click(screen.getByRole('link', { name: 'Back to inventory' }));
  expect(
    await screen.findByRole('row', { name: /Wireless Bluetooth Headphones/ }),
  ).toHaveTextContent('340');
});
it('requires confirmation before removing an in-memory row and rejects unknown details', async () => {
  const fixture = setup();
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('button', { name: 'Actions for WBH-001' }),
  );
  await user.click(screen.getByRole('menuitem', { name: 'Delete product' }));
  const dialog = screen.getByRole('dialog', { name: 'Remove sample record?' });
  await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  expect(
    screen.getByRole('button', {
      name: 'Wireless Bluetooth Headphones',
    }),
  ).toBeVisible();
  await act(() =>
    fixture.router.navigate('/admin/products-store/products/unknown'),
  );
  expect(
    await screen.findByRole('heading', { name: 'Record not found' }),
  ).toBeVisible();
});
it('shows only supplied order details and links the store-specific Sarah sample profile', async () => {
  setup('/admin/products-store/orders/ORD-2838');
  await screen.findByRole('heading', { name: 'Order ORD-2838' });
  expect(
    screen.getByRole('region', { name: 'Order line items' }),
  ).toHaveTextContent('NFC-073');
  expect(screen.getByText('FedEx Express')).toBeVisible();
  expect(
    screen.getByRole('link', { name: 'View customer profile' }),
  ).toHaveAttribute('href', '/admin/products-store/customers/CUS-10482');
});
it.each(['merchant', 'recovery'] as const)(
  'blocks %s access before any store record is rendered',
  async (role) => {
    setup('/admin/products-store', role);
    await screen.findByRole('heading', { name: 'Workspace access required' });
    expect(screen.queryByText('WBH-001')).not.toBeInTheDocument();
  },
);
