import type { StoreSegment } from '../types/products-store';
import type { StoreRow } from '../types/products-store';
// The screenshot has no purchase-category data. Never manufacture a category count.
export function segmentSampleCount(
  segment: StoreSegment,
  rows: StoreRow[],
): number | null {
  if (segment.rule === 'Purchased category') return null;
  const threshold = Number(segment.value);
  if (!Number.isFinite(threshold) || threshold < 0) return 0;
  if (segment.rule === 'Spent over')
    return rows.filter(
      (row) => (row.amountCents ?? 0) > Math.round(threshold * 100),
    ).length;
  if (segment.rule === 'Inactive for')
    return rows.filter(
      (row) =>
        row.lastPurchase &&
        Date.parse('2027-07-30T00:00:00Z') -
          Date.parse(row.lastPurchase + 'T00:00:00Z') >=
          threshold * 86400000,
    ).length;
  return 0;
}
