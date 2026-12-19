export const storeSections = [
  'catalogue',
  'inventory',
  'orders',
  'returns',
  'customers',
] as const;
export type StoreSection = (typeof storeSections)[number];
// Frontend sample view model. Future service adapters can map real domain DTOs here.
export interface StoreRow {
  id: string;
  kind: StoreSection;
  title: string;
  status: string;
  date: string;
  isReference: boolean;
  sku?: string;
  category?: string;
  amountCents?: number;
  shareLink?: string;
  stock?: number;
  variant?: string;
  reserved?: number;
  available?: number;
  warehouse?: string;
  customer?: string;
  email?: string;
  phone?: string;
  location?: string;
  items?: number;
  payment?: string;
  fulfillment?: string;
  shipping?: string;
  orderId?: string;
  reason?: string;
  orders?: number;
  segment?: string;
  lastPurchase?: string;
}
export type StoreSortKey = keyof StoreRow;
export type StoreSort = { key: StoreSortKey; direction: 'asc' | 'desc' };
export const storeFilterKeys = [
  'statuses',
  'categories',
  'levels',
  'warehouses',
  'payments',
  'fulfillments',
  'shipping',
  'reasons',
  'segments',
  'customers',
  'locations',
] as const;
export type StoreFilterKey = (typeof storeFilterKeys)[number];
export type StoreFilters = Record<StoreFilterKey, string[]> & {
  minimum: string;
  maximum: string;
  from: string;
  to: string;
  minOrders: string;
  maxOrders: string;
};
export type StoreMerchant = {
  id: string;
  name: string;
  products: number;
  logo?: string;
};
export type StockAdjustment = {
  current: number;
  reserved: number;
  reason: string;
};
export type StockHistoryRow = {
  date: string;
  adjustment: string;
  change: number;
  total: number;
  actor: string;
  reason: string;
};

export type StoreSegment = {
  id: string;
  name: string;
  rule: string;
  value: string;
};
