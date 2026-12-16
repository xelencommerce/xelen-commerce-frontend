import type {
  PaymentFilters,
  PaymentQueryRow,
  PaymentSort,
} from '../types/payments';

export const emptyPaymentFilters = (): PaymentFilters => ({
  merchants: [],
  customers: [],
  flagTypes: [],
  severities: [],
  statuses: [],
  methods: [],
  reasons: [],
  minimum: '',
  maximum: '',
  from: '',
  to: '',
  resolvedFrom: '',
  resolvedTo: '',
});
export function readPaymentFilters(params: URLSearchParams): PaymentFilters {
  const list = (key: string) =>
    (params.get(key) ?? '').split('|').filter(Boolean);
  const amount = (key: string) => {
    const value = params.get(key) ?? '';
    return /^\d+(?:\.\d{1,2})?$/.test(value) ? value : '';
  };
  const date = (key: string) => {
    const value = params.get(key) ?? '';
    return /^\d{4}-\d{2}-\d{2}$/.test(value) &&
      Number.isFinite(Date.parse(value)) &&
      new Date(value).toISOString().slice(0, 10) === value
      ? value
      : '';
  };
  return {
    merchants: list('merchants'),
    customers: list('customers'),
    flagTypes: list('flagTypes'),
    severities: list('severities'),
    statuses: list('statuses'),
    methods: list('methods'),
    reasons: list('reasons'),
    minimum: amount('minimum'),
    maximum: amount('maximum'),
    from: date('from'),
    to: date('to'),
    resolvedFrom: date('resolvedFrom'),
    resolvedTo: date('resolvedTo'),
  };
}
export function paymentFilterValues(
  filters: PaymentFilters,
): Record<string, string | null> {
  return {
    merchants: filters.merchants.join('|') || null,
    customers: filters.customers.join('|') || null,
    flagTypes: filters.flagTypes.join('|') || null,
    severities: filters.severities.join('|') || null,
    statuses: filters.statuses.join('|') || null,
    methods: filters.methods.join('|') || null,
    reasons: filters.reasons.join('|') || null,
    minimum: filters.minimum || null,
    maximum: filters.maximum || null,
    from: filters.from || null,
    to: filters.to || null,
    resolvedFrom: filters.resolvedFrom || null,
    resolvedTo: filters.resolvedTo || null,
  };
}
export function filterPayments<T extends PaymentQueryRow>(
  records: T[],
  filters: PaymentFilters,
  query: string,
  sort: PaymentSort | null,
): T[] {
  const term = query.trim().toLocaleLowerCase();
  const rows = records.filter(
    (row) =>
      (!term ||
        [
          row.id,
          row.merchant,
          row.customer,
          row.method,
          row.status,
          row.originalTransaction,
          row.reason,
        ].some((value) => value?.toLocaleLowerCase().includes(term))) &&
      (!filters.merchants.length || filters.merchants.includes(row.merchant)) &&
      (!filters.customers.length ||
        (row.customer !== undefined &&
          filters.customers.includes(row.customer))) &&
      (!filters.statuses.length || filters.statuses.includes(row.status)) &&
      (!filters.methods.length ||
        (row.method !== undefined && filters.methods.includes(row.method))) &&
      (!filters.reasons.length ||
        (row.reason !== undefined && filters.reasons.includes(row.reason))) &&
      (!filters.minimum ||
        row.amount >= Math.round(Number(filters.minimum) * 100)) &&
      (!filters.maximum ||
        row.amount <= Math.round(Number(filters.maximum) * 100)) &&
      (!filters.from || row.timestamp.slice(0, 10) >= filters.from) &&
      (!filters.to || row.timestamp.slice(0, 10) <= filters.to) &&
      (!filters.resolvedFrom ||
        (row.resolvedAt !== undefined &&
          row.resolvedAt.slice(0, 10) >= filters.resolvedFrom)) &&
      (!filters.resolvedTo ||
        (row.resolvedAt !== undefined &&
          row.resolvedAt.slice(0, 10) <= filters.resolvedTo)),
  );
  if (sort)
    rows.sort((a, b) => {
      const av = a[sort.key] ?? 0,
        bv = b[sort.key] ?? 0;
      const compared =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv));
      return (
        (sort.direction === 'asc' ? 1 : -1) * compared ||
        a.id.localeCompare(b.id)
      );
    });
  return rows;
}
export function paymentMoney(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(cents / 100);
}
export function paymentDate(value: string, time = false): string {
  const date = new Date(value);
  const day = date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return time
    ? `${day} ${date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })}`
    : day;
}
export function paymentCsv(rows: PaymentQueryRow[]): string {
  const values = [
    [
      'Source',
      'ID',
      'Merchant',
      'Customer',
      'Amount (USD)',
      'Fees (USD)',
      'Net (USD)',
      'Payment method',
      'Status',
      'Timestamp (UTC)',
      'Original transaction',
      'Reason',
      'Initiated by',
      'Minutes pending',
      'Resolution date',
    ],
    ...rows.map((row) => [
      'Figma sample — not a financial record',
      row.id,
      row.merchant,
      row.customer ?? '',
      (row.amount / 100).toFixed(2),
      row.fees === undefined ? '' : (row.fees / 100).toFixed(2),
      row.net === undefined ? '' : (row.net / 100).toFixed(2),
      row.method ?? '',
      row.status,
      row.timestamp,
      row.originalTransaction ?? '',
      row.reason ?? '',
      row.initiatedBy ?? '',
      row.pendingMinutes ?? '',
      row.resolvedAt ?? '',
    ]),
  ];
  return paymentCsvRows(values);
}
export function paymentCsvRows(values: (string | number)[][]): string {
  const quote = (value: string | number) =>
    `"${String(value)
      .replace(/^[=+\-@\t\r]/, "'$&")
      .replaceAll('"', '""')}"`;
  return '\uFEFF' + values.map((row) => row.map(quote).join(',')).join('\r\n');
}
export function downloadPaymentCsv(
  rows: PaymentQueryRow[],
  filename = 'zellen-sample-settlements.csv',
) {
  downloadSampleCsv(paymentCsv(rows), filename);
}
export function downloadSampleCsv(csv: string, filename: string) {
  const url = URL.createObjectURL(
    new Blob([csv], { type: 'text/csv;charset=utf-8' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
