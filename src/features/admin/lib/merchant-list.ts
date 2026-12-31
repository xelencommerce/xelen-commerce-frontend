import { validRange } from '@/utils/date-range';
import {
  merchantPlans,
  merchantStatuses,
  type MerchantListFilters,
  type MerchantListItem,
  type MerchantSort,
} from '../types/merchant-list';
export function readMerchantFilters(
  params: URLSearchParams,
): MerchantListFilters {
  function values<T extends string>(
    key: string,
    allowed: readonly T[],
  ): T[] | null {
    const value = params.get(key);
    return value === null
      ? null
      : [
          ...new Set(
            value
              .split(',')
              .filter((item): item is T => allowed.includes(item as T)),
          ),
        ];
  }
  const raw = params.get('channels');
  const range = {
    start: params.get('joinedFrom') ?? '',
    end: params.get('joinedTo') ?? '',
  };
  const risk = params.get('risk');
  return {
    statuses: values('status', merchantStatuses),
    plans: values('plan', [...merchantPlans, 'Premium'] as const),
    channels:
      raw === null
        ? null
        : [
            ...new Set(
              raw
                .split(',')
                .filter((value) => /^\d$/.test(value))
                .map(Number)
                .filter((value) => value <= 8),
            ),
          ],
    maxRisk:
      risk !== null &&
      risk.trim() !== '' &&
      Number.isFinite(Number(risk)) &&
      Number(risk) >= 0 &&
      Number(risk) <= 10
        ? Number(risk)
        : null,
    ...(validRange(range) ? range : { start: '', end: '' }),
  };
}
export function serializeMerchantFilters(
  filters: MerchantListFilters,
): Record<string, string | null> {
  return {
    status: filters.statuses?.join(',') ?? null,
    plan: filters.plans?.join(',') ?? null,
    channels: filters.channels?.join(',') ?? null,
    risk: filters.maxRisk?.toFixed(1) ?? null,
    joinedFrom: filters.start || null,
    joinedTo: filters.end || null,
  };
}
export function filterMerchantList(
  items: readonly MerchantListItem[],
  filters: MerchantListFilters,
  search: string,
  sort: MerchantSort | null,
): MerchantListItem[] {
  const query = search.trim().toLocaleLowerCase('en-US');
  const rows = items.filter(
    (item) =>
      (!query ||
        `${item.name} ${item.id} ${item.businessType}`
          .toLocaleLowerCase('en-US')
          .includes(query)) &&
      (filters.statuses === null || filters.statuses.includes(item.status)) &&
      (filters.plans === null || filters.plans.includes(item.plan)) &&
      (filters.channels === null ||
        filters.channels.includes(item.connectedChannels)) &&
      (filters.maxRisk === null ||
        (item.risk !== null && item.risk <= filters.maxRisk)) &&
      (!filters.start || item.joinedAt >= filters.start) &&
      (!filters.end || item.joinedAt <= filters.end),
  );
  return sort
    ? rows.sort((a, b) => {
        if (sort.key === 'risk') {
          if (a.risk === null) return b.risk === null ? 0 : 1;
          if (b.risk === null) return -1;
          return (a.risk - b.risk) * (sort.direction === 'asc' ? 1 : -1);
        }
        return (
          a[sort.key].localeCompare(b[sort.key]) *
          (sort.direction === 'asc' ? 1 : -1)
        );
      })
    : rows;
}
export function merchantCsv(items: readonly MerchantListItem[]): string {
  const cell = (value: string) =>
    `"${(/^[\s]*[=+@-]/.test(value) ? "'" : '') + value.replaceAll('"', '""')}"`;
  return [
    [
      'Data source',
      'Merchant ID',
      'Merchant name',
      'Business type',
      'Status',
      'Subscription',
      'Risk score',
      'Risk level',
      'Connected channels',
      'Date joined',
    ],
    ...items.map((item) => [
      'Sample data',
      item.id,
      item.name,
      item.businessType,
      item.status,
      item.plan,
      item.risk?.toFixed(1) ?? '',
      item.riskLevel ?? '',
      String(item.connectedChannels),
      item.joinedAt,
    ]),
  ]
    .map((row) => row.map(cell).join(','))
    .join('\r\n');
}
export function downloadMerchants(items: readonly MerchantListItem[]) {
  const url = URL.createObjectURL(
    new Blob(['\uFEFF', merchantCsv(items)], {
      type: 'text/csv;charset=utf-8',
    }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = 'xelen-sample-merchants.csv';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
