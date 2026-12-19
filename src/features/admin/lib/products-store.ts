import { validDate, validRange } from './dashboard-dates';
import {
  storeFilterKeys,
  storeSections,
  type StoreFilters,
  type StoreRow,
  type StoreSection,
  type StoreSort,
} from '../types/products-store';
import { paymentCsvRows } from './payments';
export function storeSection(value: string | null): StoreSection {
  return storeSections.includes(value as StoreSection)
    ? (value as StoreSection)
    : 'catalogue';
}
export const emptyStoreFilters = (): StoreFilters => ({
  statuses: [],
  categories: [],
  levels: [],
  warehouses: [],
  payments: [],
  fulfillments: [],
  shipping: [],
  reasons: [],
  segments: [],
  customers: [],
  locations: [],
  minOrders: '',
  maxOrders: '',
  minimum: '',
  maximum: '',
  from: '',
  to: '',
});
export function readStoreFilters(params: URLSearchParams): StoreFilters {
  const filters = emptyStoreFilters();
  for (const key of storeFilterKeys)
    filters[key] = (params.get(key) ?? '').split('|').filter(Boolean);
  for (const key of ['minimum', 'maximum', 'minOrders', 'maxOrders'] as const) {
    const value = params.get(key) ?? '';
    filters[key] = /^\d+(?:\.\d{1,2})?$/.test(value) ? value : '';
  }
  for (const key of ['from', 'to'] as const) {
    const value = params.get(key) ?? '';
    filters[key] = validDate(value) ? value : '';
  }
  return filters;
}
export function storeFilterParams(
  value: StoreFilters,
): Record<string, string | null> {
  const result: Record<string, string | null> = {};
  for (const key of storeFilterKeys) result[key] = value[key].join('|') || null;
  for (const key of [
    'minimum',
    'maximum',
    'minOrders',
    'maxOrders',
    'from',
    'to',
  ] as const)
    result[key] = value[key] || null;
  return result;
}
export function validateStoreFilters(
  value: StoreFilters,
  section: StoreSection,
): string | null {
  const numeric = section === 'inventory' ? /^\d+$/ : /^\d+(?:\.\d{1,2})?$/;
  for (const bound of [value.minimum, value.maximum])
    if (bound && (!numeric.test(bound) || !Number.isFinite(Number(bound))))
      return section === 'inventory'
        ? 'Enter nonnegative whole stock amounts.'
        : 'Enter nonnegative amounts with up to two decimal places.';
  if (
    value.minimum &&
    value.maximum &&
    Number(value.minimum) > Number(value.maximum)
  )
    return 'The minimum must not exceed the maximum.';
  if (
    (value.from || value.to) &&
    !validRange({ start: value.from, end: value.to })
  )
    return 'Choose valid start and end dates.';
  for (const v of [value.minOrders, value.maxOrders])
    if (v && !/^\d+$/.test(v)) return 'Enter nonnegative whole order counts.';
  if (
    value.minOrders &&
    value.maxOrders &&
    Number(value.minOrders) > Number(value.maxOrders)
  )
    return 'Minimum orders must not exceed maximum orders.';
  return null;
}
export function stockLevel(row: StoreRow): string {
  return row.stock === undefined
    ? 'Not applicable'
    : row.stock === 0
      ? 'Out of Stock'
      : row.stock <= 20
        ? 'Low Stock'
        : row.stock >= 2000
          ? 'Overstock'
          : 'In Stock';
}
export function filterStoreRows(
  rows: StoreRow[],
  query: string,
  filters: StoreFilters,
  sort: StoreSort | null,
): StoreRow[] {
  const text = query.trim().toLocaleLowerCase();
  const match = (values: string[], value: string | undefined) =>
    !values.length || (!!value && values.includes(value));
  const result = rows.filter((row) => {
    const amount =
      row.kind === 'inventory'
        ? row.stock
        : row.amountCents === undefined
          ? undefined
          : row.amountCents / 100;
    return (
      (!text ||
        [
          row.id,
          row.title,
          row.sku,
          row.customer,
          row.variant,
          row.orderId,
          row.email,
          row.phone,
          row.location,
        ].some((value) => value?.toLocaleLowerCase().includes(text))) &&
      match(filters.statuses, row.status) &&
      match(filters.categories, row.category) &&
      match(filters.levels, stockLevel(row)) &&
      match(filters.warehouses, row.warehouse) &&
      match(filters.payments, row.payment) &&
      match(filters.fulfillments, row.fulfillment) &&
      match(filters.shipping, row.shipping) &&
      match(filters.reasons, row.reason) &&
      match(filters.customers, row.customer) &&
      match(filters.locations, row.location) &&
      (!filters.minOrders ||
        (row.orders !== undefined &&
          row.orders >= Number(filters.minOrders))) &&
      (!filters.maxOrders ||
        (row.orders !== undefined &&
          row.orders <= Number(filters.maxOrders))) &&
      (row.kind === 'returns' ||
        !filters.minimum ||
        (amount !== undefined && amount >= Number(filters.minimum))) &&
      (row.kind === 'returns' ||
        !filters.maximum ||
        (amount !== undefined && amount <= Number(filters.maximum))) &&
      (!filters.from || (row.lastPurchase ?? row.date) >= filters.from) &&
      (!filters.to || (row.lastPurchase ?? row.date) <= filters.to)
    );
  });
  if (sort)
    result.sort((a, b) => {
      const left = a[sort.key],
        right = b[sort.key];
      const compared =
        typeof left === 'number' && typeof right === 'number'
          ? left - right
          : String(left ?? '').localeCompare(String(right ?? ''), undefined, {
              numeric: true,
            });
      return compared * (sort.direction === 'asc' ? 1 : -1);
    });
  return result;
}
export function storeCsv(rows: StoreRow[], merchant: string): string {
  return paymentCsvRows([
    [
      'Source',
      'Merchant',
      'ID',
      'Name / item',
      'SKU',
      'Category',
      'Status',
      'Date (UTC)',
      'USD amount',
      'Current stock',
      'Reserved stock',
      'Available stock',
      'Customer',
      'Items',
      'Payment',
      'Fulfillment',
      'Shipping',
      'Related order',
      'Reason',
    ],
    ...rows.map((row) => [
      'Figma sample — not a business record',
      merchant,
      row.id,
      row.title,
      row.sku ?? '',
      row.category ?? '',
      row.status,
      row.date,
      row.amountCents === undefined ? '' : (row.amountCents / 100).toFixed(2),
      row.stock ?? '',
      row.reserved ?? '',
      row.available ?? '',
      row.customer ?? '',
      row.items ?? '',
      row.payment ?? '',
      row.fulfillment ?? '',
      row.shipping ?? '',
      row.orderId ?? '',
      row.reason ?? '',
    ]),
  ]);
}
export const customerReadView = '/admin/merchant-dashboard/customers';
export function storeDate(value: string): string {
  return new Date(value + 'T00:00:00Z').toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
