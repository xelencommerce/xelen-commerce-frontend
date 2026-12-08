export type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  segments: string[];
  firstPurchase: string;
  lastPurchase: string;
  orders: number;
  spendCents: number;
  referenceProfile?: boolean;
};
export type CustomerFilters = {
  location: string;
  segment: string;
  minOrders: string;
  maxOrders: string;
  minSpend: string;
  maxSpend: string;
  from: string;
  to: string;
};
export type CustomerNote = {
  id: string;
  text: string;
  author: string;
  date: string;
};
export type SegmentRule =
  '' | 'Spent over' | 'Purchased category' | 'Inactive for';
export type CustomerSegment = {
  id: string;
  name: string;
  rule: SegmentRule;
  value: string;
  referenceCount?: number | undefined;
};
export type Purchase = {
  id: string;
  date: string;
  items: number;
  cents: number;
  payment: 'Paid' | 'Pending';
  status: 'Delivered' | 'Returned';
};
