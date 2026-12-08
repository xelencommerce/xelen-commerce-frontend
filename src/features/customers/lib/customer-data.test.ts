import { expect, it } from 'vitest';
import { customerFixtures } from '../data/customer-fixtures';
import { emptyFilters, filterCustomers } from './customer-data';
import { customerCsv, customerReport } from './customer-export';
it('filters customer identity, location, segment, numeric ranges, dates and explicit selection together', () => {
  const sarah = customerFixtures[0]!;
  const result = filterCustomers(
    customerFixtures,
    'sarah',
    {
      ...emptyFilters,
      location: 'Portland, OR',
      segment: 'High Value',
      minOrders: '10',
      maxOrders: '12',
      minSpend: '1800',
      maxSpend: '1900',
      from: '2027-07-01',
      to: '2027-07-31',
    },
    new Set([sarah.id]),
  );
  expect(result.map((value) => value.id)).toEqual([sarah.id]);
  expect(
    filterCustomers(customerFixtures, 'sarah', {
      ...emptyFilters,
      location: 'Austin, TX',
    }),
  ).toEqual([]);
  expect(
    filterCustomers(customerFixtures, 'sample customer 12', emptyFilters).some(
      (value) => value.id === 'SAMPLE-12',
    ),
  ).toBe(true);
});
it('exports selected sections and prevents spreadsheet formulas and HTML from executing', () => {
  const customer = {
    ...customerFixtures[0]!,
    name: '=HYPERLINK("https://example.invalid")',
    email: '<img src=x onerror=alert(1)>',
  };
  const csv = customerCsv([customer], {
    details: true,
    financial: false,
    segments: false,
  });
  expect(csv).toContain('"\'=HYPERLINK');
  expect(csv).not.toContain('Total spend');
  const report = customerReport([customer], {
    details: true,
    financial: true,
    segments: false,
  });
  expect(report).not.toContain('<img src=x');
  expect(report).toContain('&lt;img');
  expect(report).toContain('Sample data');
});
