import type { PaymentQueryRow, PaymentTab } from './payments';
import type { refundReasons } from '../data/refund-reasons';

export type OperationalPaymentTab =
  'pending' | 'refunds' | 'chargebacks' | 'failed';
export type PaymentSection =
  PaymentTab | OperationalPaymentTab | 'risk' | 'reporting';
export type PendingPayment = PaymentQueryRow & {
  kind: 'pending';
  customer: string;
  net: number;
  pendingMinutes: number;
  resolutionMinutes: number;
  status: 'Pending' | 'Flagged';
};
export type RefundPayment = PaymentQueryRow & {
  kind: 'refunds';
  customer: string;
  originalTransaction: string;
  reason: (typeof refundReasons)[number];
  initiatedBy: 'Client' | 'Merchant';
  status: 'Completed' | 'Processing' | 'Declined';
};
export type ChargebackPayment = PaymentQueryRow & {
  kind: 'chargebacks';
  reason: string;
  resolvedAt?: string;
  status: 'Open' | 'Under review' | 'Won' | 'Lost';
};
export type FailedPayment = PaymentQueryRow & {
  kind: 'failed';
  customer: string;
  reason: string;
  status: 'Retry scheduled' | 'No retry' | 'Retried';
};
export type OperationalPayment =
  PendingPayment | RefundPayment | ChargebackPayment | FailedPayment;
export type OperationalPaymentAction =
  | 'flag'
  | 'csv'
  | 'pdf'
  | 'delete'
  | 'transaction'
  | 'merchant'
  | 'retry'
  | 'cancel'
  | 'unavailable';
export type ThresholdMinutes = 0 | 5 | 10 | 15 | 30 | 45 | 60;
export type ThresholdConfiguration = {
  minutes: ThresholdMinutes;
  all: boolean;
};
export const thresholdOptions: readonly {
  value: string;
  label: string;
  minutes: ThresholdMinutes;
}[] = [
  { value: '0', label: 'Disabled', minutes: 0 },
  { value: '5', label: '5 minutes', minutes: 5 },
  { value: '10', label: '10 minutes', minutes: 10 },
  { value: '15', label: '15 minutes', minutes: 15 },
  { value: '30', label: '30 minutes', minutes: 30 },
  { value: '45', label: '45 minutes', minutes: 45 },
  { value: '60', label: '1 hour', minutes: 60 },
];
