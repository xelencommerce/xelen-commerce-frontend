import { expect, it } from 'vitest';
import { storeMerchants, storeSampleRows } from '../data/products-store';
import {
  emptyStoreFilters,
  filterStoreRows,
  readStoreFilters,
  storeFilterParams,
  validateStoreFilters,
} from './products-store';
import { segmentSampleCount } from './store-segments';
it('scopes store customer identities and preserves the supplied Sarah snapshot independently of Merchant customers', () => {
  const rows = storeSampleRows('customers', storeMerchants[0]!);
  expect(rows).toHaveLength(1456);
  expect(new Set(rows.map((r) => r.id)).size).toBe(1456);
  expect(rows[0]).toMatchObject({
    id: 'CUS-10482',
    title: 'Sarah Johnson',
    email: 'sarah.johnson@email.com',
    amountCents: 184723,
    orders: 12,
  });
  expect(rows[10]!.email).toContain('example.invalid');
  expect(storeSampleRows('customers', storeMerchants[1]!)[0]).toMatchObject({
    title: 'Sample customer 1',
    isReference: false,
  });
});
it('combines customer location, whole-order, spend, purchase-date and search conditions', () => {
  const rows = storeSampleRows('customers', storeMerchants[0]!);
  const filters = {
    ...emptyStoreFilters(),
    locations: ['Portland, OR'],
    minOrders: '5',
    maximum: '2000',
    from: '2027-07-25',
    to: '2027-07-25',
  };
  expect(
    filterStoreRows(rows, 'sarah.johnson', filters, null).map((r) => r.id),
  ).toEqual(['CUS-10482']);
  expect(
    filterStoreRows(rows, 'sarah', { ...filters, minOrders: '13' }, null),
  ).toEqual([]);
  expect(
    readStoreFilters(
      new URLSearchParams(
        Object.entries(storeFilterParams(filters)).filter(
          (v): v is [string, string] => v[1] !== null,
        ),
      ),
    ),
  ).toEqual(filters);
  expect(
    validateStoreFilters({ ...filters, minOrders: '1.5' }, 'customers'),
  ).toContain('whole');
  expect(
    validateStoreFilters(
      { ...filters, minOrders: '6', maxOrders: '5' },
      'customers',
    ),
  ).toContain('Minimum orders');
});
it('filters returns by customer, status and reason without requiring nonexistent refund amounts', () => {
  const rows = storeSampleRows('returns', storeMerchants[0]!);
  const filters = {
    ...emptyStoreFilters(),
    customers: ['Sarah Johnson'],
    statuses: ['Requested'],
    reasons: ['Defective'],
    from: '2027-07-01',
    to: '2027-07-30',
  };
  expect(
    filterStoreRows(
      rows,
      '',
      { ...filters, minimum: '0', maximum: '1000' },
      null,
    ).map((r) => r.id),
  ).toEqual(['RTN-0341']);
});
it('counts only supported sample segment rules and never invents category statistics', () => {
  const rows = storeSampleRows('customers', storeMerchants[0]!).slice(0, 10);
  const segment = { id: 'x', name: 'Value', rule: 'Spent over', value: '1000' };
  expect(segmentSampleCount(segment, rows)).toBe(3);
  expect(
    segmentSampleCount({ ...segment, rule: 'Inactive for', value: '10' }, rows),
  ).toBe(3);
  expect(
    segmentSampleCount(
      { ...segment, rule: 'Purchased category', value: 'Shoes' },
      rows,
    ),
  ).toBeNull();
});
