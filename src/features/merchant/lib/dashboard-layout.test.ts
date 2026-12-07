import { describe, expect, it } from 'vitest';
import { defaultLayout, addWidget, moveSection } from './dashboard-layout';
import {
  merchantDashboardSource,
  appointments,
  offers,
  supportHistory,
} from '../data/dashboard-fixtures';
import { previousRange } from '@/utils/date-range';
describe('Merchant dashboard presentation', () => {
  it('keeps retail, booking and digital reference figures separate', () => {
    expect(merchantDashboardSource.get('retail').revenue[0]!.value).toBe(
      '$48,234.50',
    );
    expect(merchantDashboardSource.get('bookings').revenue[0]!.value).toBe(
      '$18,420.00',
    );
    expect(merchantDashboardSource.get('digital').revenue[0]!.value).toBe(
      '$22,960.00',
    );
    expect(
      defaultLayout('retail').some((section) => section.id === 'customers'),
    ).toBe(true);
    expect(
      defaultLayout('bookings').some((section) =>
        section.widgets.includes('appointments'),
      ),
    ).toBe(true);
    expect(
      defaultLayout('digital').some((section) =>
        section.widgets.includes('offers'),
      ),
    ).toBe(true);
    expect([
      appointments.rows.length,
      offers.rows.length,
      supportHistory.rows.length,
    ]).toEqual([14, 14, 23]);
  });
  it('reorders and adds widgets without mutating another reference or duplicating widgets', () => {
    const original = defaultLayout('bookings'),
      moved = moveSection(original, 'revenue', 1);
    expect(original[1]!.id).toBe('revenue');
    expect(moved[2]!.id).toBe('revenue');
    const added = addWidget(original, 'customer-acquisition', 'customers');
    expect(added.at(-1)?.widgets).toEqual(['customer-acquisition']);
    expect(addWidget(added, 'customer-acquisition', 'customers')).toEqual(
      added,
    );
    expect(original.some((section) => section.id === 'customers')).toBe(false);
  });
  it('compares inclusive UTC reporting periods without daylight-saving shifts', () => {
    expect(previousRange({ start: '2026-03-01', end: '2026-03-07' })).toEqual({
      start: '2026-02-22',
      end: '2026-02-28',
    });
    expect(previousRange({ start: '2028-03-01', end: '2028-03-01' })).toEqual({
      start: '2028-02-29',
      end: '2028-02-29',
    });
  });
});
