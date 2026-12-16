export type PaymentTab = 'ledger' | 'settlements';
export type PaymentStatus =
  'Pending' | 'Completed' | 'Failed' | 'Refunded' | 'Disputed' | 'Processing';

export type PaymentQueryRow = {
  id: string;
  merchant: string;
  amount: number;
  status: string;
  timestamp: string;
  customer?: string;
  method?: string;
  fees?: number;
  net?: number;
  originalTransaction?: string;
  reason?: string;
  initiatedBy?: string;
  pendingMinutes?: number;
  resolutionMinutes?: number;
  resolvedAt?: string;
};
export type PaymentRecord = PaymentQueryRow & {
  kind: PaymentTab;
  status: PaymentStatus;
};

export type PaymentFilters = {
  merchants: string[];
  customers: string[];
  flagTypes: string[];
  severities: string[];
  statuses: string[];
  methods: string[];
  reasons: string[];
  minimum: string;
  maximum: string;
  from: string;
  to: string;
  resolvedFrom: string;
  resolvedTo: string;
};

export type PaymentSort = {
  key:
    | 'amount'
    | 'fees'
    | 'status'
    | 'timestamp'
    | 'merchant'
    | 'customer'
    | 'reason'
    | 'initiatedBy'
    | 'pendingMinutes'
    | 'resolutionMinutes';
  direction: 'asc' | 'desc';
};

export const transactionStatuses: readonly PaymentStatus[] = [
  'Completed',
  'Pending',
  'Failed',
  'Refunded',
  'Disputed',
];
export const settlementStatuses: readonly PaymentStatus[] = [
  'Completed',
  'Processing',
  'Pending',
  'Failed',
];
export const paymentMethods = [
  'Card',
  'Credit Card',
  'Debit Card',
  'Wire Transfer',
  'Bank Transfer',
  'Invoice',
  'PayPal',
] as const;
