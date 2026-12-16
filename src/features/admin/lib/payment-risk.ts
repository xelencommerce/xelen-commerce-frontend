import type { RiskFlag } from '../types/payment-risk';
import type { PaymentFilters, PaymentSort } from '../types/payments';
export function filterRiskFlags(
  rows: RiskFlag[],
  filters: PaymentFilters,
  query: string,
  sort: PaymentSort | null,
): RiskFlag[] {
  const term = query.trim().toLocaleLowerCase();
  const result = rows.filter(
    (row) =>
      (!term ||
        [
          row.id,
          row.merchant,
          row.type,
          row.trigger,
          row.status,
          row.severity,
        ].some((value) => value.toLocaleLowerCase().includes(term))) &&
      (!filters.merchants.length || filters.merchants.includes(row.merchant)) &&
      (!filters.statuses.length || filters.statuses.includes(row.status)) &&
      (!filters.flagTypes.length || filters.flagTypes.includes(row.type)) &&
      (!filters.severities.length ||
        filters.severities.includes(row.severity)) &&
      (!filters.from || row.timestamp.slice(0, 10) >= filters.from) &&
      (!filters.to || row.timestamp.slice(0, 10) <= filters.to),
  );
  if (
    sort &&
    (sort.key === 'merchant' ||
      sort.key === 'timestamp' ||
      sort.key === 'status')
  ) {
    const key = sort.key;
    result.sort(
      (a, b) =>
        (sort.direction === 'asc' ? 1 : -1) * a[key].localeCompare(b[key]) ||
        a.id.localeCompare(b.id),
    );
  }
  return result;
}
