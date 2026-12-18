import { describe, it, expect } from 'vitest';
import {
  storeMerchants,
  storeSampleRows,
  catalogueReference,
  inventoryReference,
  orderReference,
  returnReference,
} from '../data/products-store';
import {
  emptyStoreFilters,
  filterStoreRows,
  readStoreFilters,
  storeFilterParams,
  validateStoreFilters,
  storeCsv,
} from './products-store';
import { stockAdjustmentSchema } from '../schemas/store-stock';
import { storeOrderCsv } from './store-order-export';
describe('Products & Store reference behavior', () => {
  it('preserves approved values and creates labelled, distinct, merchant-scoped samples', () => {
    expect(catalogueReference[0]).toMatchObject({
      id: 'WBH-001',
      amountCents: 8999,
      stock: 1230,
    });
    expect(inventoryReference[0]).toMatchObject({
      stock: 245,
      reserved: 12,
      available: 233,
    });
    expect(orderReference.at(-1)).toMatchObject({
      id: 'ORD-2838',
      customer: 'Sarah Johnson',
      amountCents: 24497,
    });
    expect(returnReference[1]).toMatchObject({
      id: 'RTN-0341',
      orderId: 'ORD-2838',
      reason: 'Defective',
    });
    for (const [section, count] of [
      ['catalogue', 1196],
      ['inventory', 1847],
      ['orders', 2847],
      ['returns', 342],
    ] as const) {
      const rows = storeSampleRows(section, storeMerchants[0]!);
      expect(rows).toHaveLength(count);
      expect(new Set(rows.map((row) => row.id)).size).toBe(count);
      expect(rows[10]?.id).toContain('SAMPLE-');
    }
    expect(storeSampleRows('catalogue', storeMerchants[2]!)).toHaveLength(6393);
    expect(
      storeSampleRows('catalogue', storeMerchants[2]!)[0]?.isReference,
    ).toBe(false);
  });
  it('combines search, stock/category/status, amount and UTC filters without changing inputs', () => {
    const filters = {
      ...emptyStoreFilters(),
      levels: ['Low Stock'],
      categories: ['Course', 'Subscription'],
    };
    expect(
      filterStoreRows(inventoryReference, '', filters, null).map(
        (row) => row.id,
      ),
    ).toEqual(['PYM-031', 'RSP-067']);
    expect(
      filterStoreRows(
        catalogueReference,
        'WBH',
        {
          ...emptyStoreFilters(),
          statuses: ['Active'],
          minimum: '80',
          maximum: '100',
          from: '2027-07-20',
          to: '2027-07-20',
        },
        null,
      ),
    ).toHaveLength(1);
    const sorted = filterStoreRows(
      inventoryReference,
      '',
      emptyStoreFilters(),
      { key: 'available', direction: 'desc' },
    );
    expect(sorted[0]?.available).toBe(1844);
    expect(inventoryReference[0]?.available).toBe(233);
  });
  it('round-trips URL filter state, rejects reversed and invalid bounds and ignores malformed dates', () => {
    const filters = {
      ...emptyStoreFilters(),
      statuses: ['Active'],
      minimum: '24',
      maximum: '240',
    };
    const params = new URLSearchParams(
      Object.entries(storeFilterParams(filters)).filter(
        (pair): pair is [string, string] => pair[1] !== null,
      ),
    );
    expect(readStoreFilters(params)).toEqual(filters);
    expect(
      readStoreFilters(new URLSearchParams('from=2027-02-30&maximum=-2')).from,
    ).toBe('');
    expect(
      validateStoreFilters({ ...filters, minimum: '241' }, 'catalogue'),
    ).toContain('minimum');
    expect(
      validateStoreFilters({ ...filters, minimum: '1.5' }, 'inventory'),
    ).toContain('whole');
  });
  it('requires integer quantities and a reason, and prevents negative available inventory', () => {
    expect(
      stockAdjustmentSchema.safeParse({
        current: '340',
        reserved: '241',
        reason: 'New delivery',
      }).success,
    ).toBe(true);
    for (const value of [
      { current: '', reserved: '0', reason: 'Delivery' },
      { current: '1.5', reserved: '0', reason: 'Delivery' },
      { current: '-1', reserved: '0', reason: 'Delivery' },
      { current: '12', reserved: '13', reason: 'Delivery' },
      { current: '12', reserved: '0', reason: '   ' },
    ])
      expect(stockAdjustmentSchema.safeParse(value).success).toBe(false);
  });
  it('exports the chosen order only with its supplied line items and no unrelated payment details', () => {
    const csv = storeOrderCsv(orderReference.at(-1)!, 'Giant Supply Co.');
    expect(csv).toContain('FedEx Express');
    expect(csv).toContain('WBH-001');
    expect(csv).toContain('NFC-073');
    expect(csv).toContain('Figma sample');
    expect(storeOrderCsv(orderReference[0]!, 'Giant Supply Co.')).not.toContain(
      'TXN-8847291',
    );
    expect(
      storeCsv([{ ...catalogueReference[0]!, title: '=SUM(A1)' }], 'Sample'),
    ).toContain("'=SUM(A1)");
  });
});
