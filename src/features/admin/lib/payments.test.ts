import { describe, expect, it } from 'vitest';
import { paymentReference, settlementItems } from '../data/payments';
import {
  emptyPaymentFilters,
  filterPayments,
  paymentCsv,
  paymentFilterValues,
  paymentMoney,
  readPaymentFilters,
} from './payments';

describe('payment reference queries', () => {
  it('preserves supplied amounts and distinct table/detail records without invented account details', () => {
    expect(paymentReference.ledger).toHaveLength(1196);
    expect(paymentReference.settlements).toHaveLength(1196);
    expect(settlementItems).toHaveLength(23);
    expect(
      paymentReference.ledger.find((row) => row.id === 'TXN-89453')?.amount,
    ).toBe(34200);
    expect(paymentReference.settlements[0]).toMatchObject({
      id: 'STL-88453',
      amount: 452000,
      fees: 13108,
      net: 438892,
    });
    expect(paymentMoney(34200)).toBe('$342.00');
    expect(paymentReference.ledger[10]?.merchant).toContain('Sample merchant');
    expect(new Set(paymentReference.ledger.map((row) => row.id)).size).toBe(
      1196,
    );
  });
  it('combines merchant, status, method, amount and inclusive UTC dates', () => {
    const rows = filterPayments(
      paymentReference.ledger,
      {
        ...emptyPaymentFilters(),
        merchants: ['Apex Retail Solutions'],
        statuses: ['Completed'],
        methods: ['Credit Card'],
        minimum: '342',
        maximum: '342.00',
        from: '2027-07-12',
        to: '2027-07-12',
      },
      'emma',
      null,
    );
    expect(rows.map((row) => row.id)).toEqual(['TXN-89453']);
    expect(
      filterPayments(
        paymentReference.ledger,
        { ...emptyPaymentFilters(), maximum: '0' },
        '',
        null,
      ),
    ).toEqual([]);
  });
  it('sorts without modifying reference order and returns a real empty result', () => {
    const first = paymentReference.ledger[0];
    const rows = filterPayments(
      paymentReference.ledger,
      emptyPaymentFilters(),
      '',
      { key: 'amount', direction: 'asc' },
    );
    expect(rows[0]!.amount).toBeLessThanOrEqual(rows[1]!.amount);
    expect(paymentReference.ledger[0]).toBe(first);
    expect(
      filterPayments(
        paymentReference.ledger,
        emptyPaymentFilters(),
        'not-a-sample-record',
        null,
      ),
    ).toEqual([]);
  });
  it('ignores malformed amount/date URL inputs and round-trips filter values', () => {
    const invalid = readPaymentFilters(
      new URLSearchParams('minimum=-2&maximum=Infinity&from=2027-02-30&to=bad'),
    );
    expect(invalid).toEqual(emptyPaymentFilters());
    const filters = {
      ...emptyPaymentFilters(),
      merchants: ['Giant Supply Co.'],
      statuses: ['Processing'],
      from: '2027-07-12',
      to: '2027-07-12',
    };
    const params = new URLSearchParams();
    Object.entries(paymentFilterValues(filters)).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    expect(readPaymentFilters(params)).toEqual(filters);
  });
  it('labels CSV samples, preserves cents and neutralizes spreadsheet formulas', () => {
    const csv = paymentCsv([
      {
        ...paymentReference.settlements[0]!,
        merchant: '=HYPERLINK("example")',
      },
    ]);
    expect(csv).toContain('Figma sample — not a financial record');
    expect(csv).toContain('"4520.00","131.08","4388.92"');
    expect(csv).toContain('"\'=HYPERLINK(""example"")"');
  });
});
