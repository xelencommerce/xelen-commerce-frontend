import { expect, it } from 'vitest';
import { referenceMerchants } from '../data/merchant-list';
import {
  filterMerchantList,
  merchantCsv,
  readMerchantFilters,
} from './merchant-list';
it('combines verification, plan, channel, risk and UTC joined-date filters without changing fixtures', () => {
  const params = new URLSearchParams({
    status: 'Verified',
    plan: 'Enterprise',
    channels: '4',
    risk: '3.0',
    joinedFrom: '2027-10-24',
    joinedTo: '2027-10-24',
  });
  const rows = filterMerchantList(
    referenceMerchants,
    readMerchantFilters(params),
    '',
    { key: 'name', direction: 'asc' },
  );
  expect(rows.map((row) => row.name)).toEqual(['Apex Retail Solutions']);
  expect(referenceMerchants).toHaveLength(1196);
  expect(referenceMerchants[0]?.status).toBe('Verified');
});
it('rejects invalid URL values and distinguishes an empty selection from all values', () => {
  const filters = readMerchantFilters(
    new URLSearchParams(
      'status=SUPER_ADMIN&plan=&channels=NaN,99,-1&risk=Infinity&joinedFrom=2027-02-31&joinedTo=2027-01-01',
    ),
  );
  expect(filters).toEqual({
    statuses: [],
    plans: [],
    channels: [],
    maxRisk: null,
    start: '',
    end: '',
  });
  expect(filterMerchantList(referenceMerchants, filters, '', null)).toEqual([]);
  expect(
    filterMerchantList(
      referenceMerchants,
      readMerchantFilters(new URLSearchParams()),
      'GlobalTech',
      null,
    ).map((row) => row.name),
  ).toEqual(['GlobalTech Inc.']);
});
it('exports labelled samples with escaped spreadsheet cells', () => {
  const csv = merchantCsv([
    { ...referenceMerchants[0]!, name: '=HYPERLINK("bad")' },
  ]);
  expect(csv).toContain('"Sample data"');
  expect(csv).toContain('"\'=HYPERLINK(""bad"")"');
  expect(csv).toContain('"2027-10-24"');
});

it('keeps unrated new merchants last in both risk sort directions and exports an empty risk', () => {
  const rated = referenceMerchants[0]!;
  const pending = { ...rated, id: 'pending', risk: null, riskLevel: null };
  for (const direction of ['asc', 'desc'] as const) {
    expect(
      filterMerchantList(
        [pending, rated],
        readMerchantFilters(new URLSearchParams()),
        '',
        { key: 'risk', direction },
      ).map((row) => row.id),
    ).toEqual([rated.id, 'pending']);
  }
  expect(merchantCsv([pending])).not.toContain('NaN');
  expect(
    filterMerchantList(
      [pending],
      readMerchantFilters(new URLSearchParams('risk=10')),
      '',
      null,
    ),
  ).toEqual([]);
});
