import type {
  Customer,
  CustomerFilters,
  CustomerSegment,
} from '../types/customer';

export const emptyFilters: CustomerFilters = {
  location: '',
  segment: '',
  minOrders: '',
  maxOrders: '',
  minSpend: '',
  maxSpend: '',
  from: '',
  to: '',
};
export function readFilters(params: URLSearchParams): CustomerFilters {
  return Object.fromEntries(
    Object.keys(emptyFilters).map((key) => [key, params.get(key) ?? '']),
  ) as CustomerFilters;
}
export function filterCustomers(
  customers: Customer[],
  query: string,
  filters: CustomerFilters,
  selected?: ReadonlySet<string>,
): Customer[] {
  const search = query.trim().toLocaleLowerCase();
  return customers.filter(
    (customer) =>
      (!search ||
        `${customer.name} ${customer.email} ${customer.phone} ${customer.location}`
          .toLocaleLowerCase()
          .includes(search)) &&
      (!filters.location || customer.location === filters.location) &&
      (!filters.segment || customer.segments.includes(filters.segment)) &&
      (!filters.minOrders || customer.orders >= Number(filters.minOrders)) &&
      (!filters.maxOrders || customer.orders <= Number(filters.maxOrders)) &&
      (!filters.minSpend ||
        customer.spendCents >= Math.round(Number(filters.minSpend) * 100)) &&
      (!filters.maxSpend ||
        customer.spendCents <= Math.round(Number(filters.maxSpend) * 100)) &&
      (!filters.from || customer.lastPurchase >= filters.from) &&
      (!filters.to || customer.lastPurchase <= filters.to) &&
      (!selected || selected.has(customer.id)),
  );
}
export function segmentCount(
  segment: CustomerSegment,
  customers: Customer[],
): number {
  if (segment.referenceCount !== undefined) return segment.referenceCount;
  if (!segment.value || !Number.isFinite(Number(segment.value))) return 0;
  if (segment.rule === 'Spent over')
    return customers.filter(
      (customer) => customer.spendCents > Number(segment.value) * 100,
    ).length;
  if (segment.rule === 'Inactive for')
    return customers.filter(
      (customer) =>
        Date.parse('2027-07-28T00:00:00Z') -
          Date.parse(`${customer.lastPurchase}T00:00:00Z`) >=
        Number(segment.value) * 86400000,
    ).length;
  return 0;
}
export function money(cents: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(cents / 100);
}
export function customerDate(value: string) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00Z`));
}
export function csvCell(value: string): string {
  const safe = /^[=+@\-\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}
