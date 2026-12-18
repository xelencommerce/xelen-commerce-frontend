import { describe, expect, it } from 'vitest';
import {
  extendedReportTables,
  reportDefaults,
  reportDefaultSections,
} from '../data/extended-payment-reports';
import {
  extendedReportCsv,
  monthRange,
  reportRange,
  validReportSelection,
  selectedReportKpis,
} from './extended-payment-reports';
import type {
  ReportSelection,
  ExtendedReportKind,
} from '../types/payment-reports';
const selection = (kind: ExtendedReportKind): ReportSelection => ({
  kind,
  range: reportDefaults[kind],
  merchant: '',
  sections: reportDefaultSections[kind],
});
describe('extended Figma report exports', () => {
  it('preserves exact visible amounts and labels additional records for honest pagination', () => {
    expect(extendedReportTables['settlement-history'][0]).toMatchObject({
      merchant: 'Apex Retail Solutions',
      grossCents: 4825000,
      netCents: 4680250,
    });
    expect(extendedReportTables.profitability[0]).toMatchObject({
      grossCents: 214500000,
      platformFeeCents: 3217500,
      netCents: 208065000,
    });
    for (const rows of Object.values(extendedReportTables)) {
      expect(rows).toHaveLength(156);
      expect(new Set(rows.map((row) => row.id)).size).toBe(156);
      expect(rows[15]?.merchant).toContain('Sample report merchant');
    }
  });
  it('validates complete UTC months and falls back safely for invalid date URLs', () => {
    expect(monthRange('2028-02')).toEqual({
      start: '2028-02-01',
      end: '2028-02-29',
    });
    expect(monthRange('2027-02')?.end).toBe('2027-02-28');
    expect(monthRange('2027-13')).toBeNull();
    expect(
      reportRange(
        'weekly',
        new URLSearchParams('reportStart=2027-02-30&reportEnd=2027-03-01'),
      ),
    ).toEqual(reportDefaults.weekly);
  });
  it('exports all weekly sections and all rows independently of visible table pages', () => {
    const csv = extendedReportCsv(selection('weekly'));
    expect(csv).toContain('Figma sample');
    expect(csv).toContain('Refund & Chargeback Rates');
    expect(csv).toContain('Sample report merchant 156');
    expect(csv).toContain('New flags');
  });
  it('omits unchecked monthly sections and their associated overview metrics', () => {
    const value = { ...selection('monthly'), sections: ['risk'] };
    const csv = extendedReportCsv(value);
    expect(csv).toContain('Risk overview');
    expect(csv).not.toContain('Financial summary');
    expect(csv).not.toContain('Net settlements');
    expect(csv).not.toContain('Merchant profitability ranking');
    expect(selectedReportKpis(value).map((row) => row.title)).toEqual([
      'Risk level',
    ]);
  });
  it('filters profitability merchants and excludes unchecked net columns and KPIs', () => {
    const value = {
      ...selection('profitability'),
      merchant: 'Apex Retail Solutions',
    };
    const csv = extendedReportCsv(value);
    expect(csv).toContain('Apex Retail Solutions');
    expect(csv).not.toContain('Loom Logistics');
    expect(csv).toContain('Platform fee');
    expect(csv).not.toContain('Net payable');
    expect(selectedReportKpis(value)).toHaveLength(3);
  });
  it('requires at least one supported optional section and rejects invalid ranges', () => {
    expect(
      validReportSelection({ ...selection('monthly'), sections: [] }),
    ).toBe(false);
    expect(
      validReportSelection({
        ...selection('profitability'),
        sections: ['financial'],
      }),
    ).toBe(false);
    expect(
      validReportSelection({
        ...selection('weekly'),
        range: { start: '2027-07-16', end: '2027-07-15' },
      }),
    ).toBe(false);
  });
});
