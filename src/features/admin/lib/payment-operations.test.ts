import { expect, it } from 'vitest';
import {
  pendingPayments,
  refundPayments,
  chargebackPayments,
} from '../data/payment-operations';
import { refundReasons } from '../data/refund-reasons';
import {
  applyPendingFlags,
  formatPendingTime,
  formatResolution,
} from './payment-operations';
import {
  emptyPaymentFilters,
  filterPayments,
  paymentCsv,
  readPaymentFilters,
} from './payments';

it('keeps reference records distinct, uses cents and labels additional records as samples', () => {
  expect(pendingPayments).toHaveLength(1196);
  expect(refundPayments).toHaveLength(1196);
  expect(chargebackPayments).toHaveLength(238);
  expect(pendingPayments[0]).toMatchObject({
    id: 'TXN-88453',
    amount: 452000,
    net: 438892,
    pendingMinutes: 8,
  });
  expect(refundPayments[0]).toMatchObject({
    id: 'RFD-10234',
    originalTransaction: 'TXN-89456',
    amount: 23475,
    reason: 'Item not received',
  });
  expect(chargebackPayments[0]).toMatchObject({
    id: 'CB-30124',
    status: 'Open',
  });
  expect(chargebackPayments[0]?.resolvedAt).toBeUndefined();
  for (const rows of [pendingPayments, refundPayments, chargebackPayments]) {
    expect(new Set(rows.map((row) => row.id)).size).toBe(rows.length);
    expect(rows[10]?.merchant).toContain('Sample');
  }
  expect(refundReasons).toHaveLength(10);
});
it('computes strict threshold flags, disables automatic rules and preserves manual flags without changing sources', () => {
  const rows = applyPendingFlags(pendingPayments, 30, new Map(), new Set());
  expect(rows.filter((row) => row.status === 'Flagged')).toHaveLength(12);
  expect(
    applyPendingFlags(pendingPayments, 0, new Map(), new Set()).filter(
      (row) => row.status === 'Flagged',
    ),
  ).toHaveLength(0);
  const manual = applyPendingFlags(
    pendingPayments,
    0,
    new Map(),
    new Set(['TXN-88453']),
  );
  expect(
    manual.filter((row) => row.status === 'Flagged').map((row) => row.id),
  ).toEqual(['TXN-88453']);
  const overrides = applyPendingFlags(
    pendingPayments,
    30,
    new Map([['TXN-88450', 0]]),
    new Set(),
  );
  expect(overrides.find((row) => row.id === 'TXN-88450')?.status).toBe(
    'Pending',
  );
  expect(overrides.find((row) => row.id === 'TXN-88449')?.status).toBe(
    'Flagged',
  );
  expect(pendingPayments.find((row) => row.id === 'TXN-88450')?.status).toBe(
    'Flagged',
  );
  expect(formatPendingTime(65)).toBe('1h 05 min');
  expect(formatPendingTime(225)).toBe('3h 45 min');
  expect(formatResolution(60)).toBe('~1 hour');
  expect(formatResolution(120)).toBe('~2 hours');
});
it('filters refund reasons and exact original IDs, and exports source attribution', () => {
  const rows = filterPayments(
    refundPayments,
    { ...emptyPaymentFilters(), reasons: ['Defective product'] },
    'TXN-89410',
    null,
  );
  expect(rows.map((row) => row.id)).toEqual(['RFD-10233']);
  const csv = paymentCsv(rows);
  expect(csv).toContain('Figma sample');
  expect(csv).toContain('TXN-89410');
  expect(csv).toContain('Defective product');
});
it('filters filing/resolution ranges without treating unresolved chargebacks as resolved', () => {
  const filters = readPaymentFilters(
    new URLSearchParams(
      'resolvedFrom=2027-07-15&resolvedTo=2027-07-15&from=2027-07-01&to=2027-07-14',
    ),
  );
  expect(
    filterPayments(chargebackPayments, filters, '', null).map((row) => row.id),
  ).toEqual(['CB-30122']);
  expect(
    readPaymentFilters(new URLSearchParams('resolvedFrom=2027-02-30'))
      .resolvedFrom,
  ).toBe('');
});
