import { expect, it } from 'vitest';
import { riskFlags } from '../data/payment-risk';
import { failedPayments } from '../data/failed-payments';
import { dailyReportKpis } from '../data/payment-reports';
import { filterRiskFlags } from './payment-risk';
import { dailyReportCsv } from './payment-reports';
import {
  emptyPaymentFilters,
  filterPayments,
  readPaymentFilters,
  paymentFilterValues,
} from './payments';
it('keeps distinct labelled samples, correct cents and the supplied active-risk summary', () => {
  expect(failedPayments).toHaveLength(156);
  expect(riskFlags).toHaveLength(47);
  expect(new Set(failedPayments.map((row) => row.id)).size).toBe(156);
  expect(new Set(riskFlags.map((row) => row.id)).size).toBe(47);
  expect(riskFlags.filter((row) => row.severity === 'Critical')).toHaveLength(
    4,
  );
  expect(riskFlags.filter((row) => row.status === 'Under review')).toHaveLength(
    12,
  );
  expect(failedPayments[0]).toMatchObject({
    amount: 34200,
    reason: 'Insufficient funds',
  });
  expect(failedPayments[10]?.merchant).toContain('Sample');
});
it('combines risk type, severity, merchant and UTC dates without mutating samples', () => {
  const filters = {
    ...emptyPaymentFilters(),
    merchants: ['Apex Retail Solutions', 'Nova Software'],
    severities: ['Critical'],
    flagTypes: ['High refund rate'],
    from: '2027-07-15',
    to: '2027-07-15',
  };
  expect(
    filterRiskFlags(riskFlags, filters, 'refund', null).map((row) => row.id),
  ).toEqual(['FLG-9021']);
  expect(
    filterRiskFlags(
      riskFlags,
      { ...filters, statuses: ['Under review'] },
      '',
      null,
    ),
  ).toHaveLength(0);
  expect(riskFlags[0]?.status).toBe('Open');
});
it('preserves failed-customer and risk filters across URL serialization', () => {
  const filters = {
    ...emptyPaymentFilters(),
    customers: ['Sarah Mitchell'],
    reasons: ['Insufficient funds'],
    severities: ['Critical'],
    flagTypes: ['Volume spike'],
  };
  const params = new URLSearchParams(
    Object.entries(paymentFilterValues(filters)).filter(
      (entry): entry is [string, string] => entry[1] !== null,
    ),
  );
  expect(readPaymentFilters(params)).toEqual(filters);
  expect(
    filterPayments(failedPayments, filters, 'TXN-78341', null).map(
      (row) => row.id,
    ),
  ).toEqual(['TXN-78341']);
});
it('exports fixed attributed reference values and selected dates without claiming new calculations', () => {
  const csv = dailyReportCsv('2027-07-16');
  expect(csv).toContain('Figma sample');
  expect(csv).toContain('2027-07-16');
  expect(csv).toContain('2027-07-15');
  expect(csv).toContain('1,245,790.40');
  expect(csv).not.toContain('name@company.com');
  expect(dailyReportKpis[0]?.value).toBe('12,847');
});
