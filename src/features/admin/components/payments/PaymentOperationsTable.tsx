import type { ReactNode } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Flag,
  Store,
  RotateCw,
  CircleX,
  Trash2,
} from 'lucide-react';
import { paymentDate, paymentMoney } from '../../lib/payments';
import {
  formatPendingTime,
  formatResolution,
} from '../../lib/payment-operations';
import type {
  OperationalPayment,
  OperationalPaymentTab,
  OperationalPaymentAction,
} from '../../types/payment-operations';
import type { PaymentSort } from '../../types/payments';
import { PaymentBadge } from './PaymentControls';
import { PaymentDataTable } from './PaymentDataTable';
import { PaymentRowMenu, type PaymentMenuOption } from './PaymentRowMenu';

type Column = {
  label: string;
  width?: number;
  sort?: PaymentSort['key'];
  mono?: boolean;
  render: (row: OperationalPayment) => ReactNode;
};
function columnsFor(tab: OperationalPaymentTab): Column[] {
  if (tab === 'pending')
    return [
      { label: 'ID', width: 120, mono: true, render: (row) => row.id },
      { label: 'Merchant', render: (row) => row.merchant },
      { label: 'Customer', width: 140, render: (row) => row.customer },
      {
        label: 'Amount',
        width: 130,
        sort: 'amount',
        mono: true,
        render: (row) => paymentMoney(row.amount),
      },
      {
        label: 'Net amount',
        width: 130,
        mono: true,
        render: (row) =>
          row.net === undefined ? 'Unavailable' : paymentMoney(row.net),
      },
      {
        label: 'Time pending',
        width: 140,
        sort: 'pendingMinutes',
        render: (row) =>
          row.kind === 'pending' ? formatPendingTime(row.pendingMinutes) : '—',
      },
      {
        label: 'Expected resolution',
        width: 190,
        sort: 'resolutionMinutes',
        render: (row) =>
          row.kind === 'pending'
            ? formatResolution(row.resolutionMinutes)
            : '—',
      },
      {
        label: 'Status',
        width: 110,
        sort: 'status',
        render: (row) => <PaymentBadge status={row.status} />,
      },
    ];
  if (tab === 'failed')
    return [
      {
        label: 'Transaction ID',
        width: 110,
        mono: true,
        render: (row) => row.id,
      },
      { label: 'Merchant', render: (row) => row.merchant },
      { label: 'Customer', width: 140, render: (row) => row.customer },
      {
        label: 'Amount',
        width: 110,
        mono: true,
        render: (row) => paymentMoney(row.amount),
      },
      { label: 'Failure reason', width: 170, render: (row) => row.reason },
      {
        label: 'Timestamp',
        width: 150,
        render: (row) => paymentDate(row.timestamp, true),
      },
      {
        label: 'Status',
        width: 140,
        render: (row) => <PaymentBadge status={row.status} />,
      },
    ];
  if (tab === 'refunds')
    return [
      { label: 'Refund ID', width: 112, mono: true, render: (row) => row.id },
      {
        label: 'Original transaction',
        width: 160,
        mono: true,
        render: (row) => row.originalTransaction,
      },
      { label: 'Merchant', sort: 'merchant', render: (row) => row.merchant },
      {
        label: 'Customer',
        width: 130,
        sort: 'customer',
        render: (row) => row.customer,
      },
      {
        label: 'Amount',
        width: 110,
        sort: 'amount',
        mono: true,
        render: (row) => paymentMoney(row.amount),
      },
      {
        label: 'Reason',
        width: 170,
        sort: 'reason',
        render: (row) => row.reason,
      },
      {
        label: 'Status',
        width: 124,
        sort: 'status',
        render: (row) => <PaymentBadge status={row.status} />,
      },
      {
        label: 'Initiated by',
        width: 130,
        sort: 'initiatedBy',
        render: (row) => row.initiatedBy,
      },
      {
        label: 'Date',
        width: 104,
        render: (row) => paymentDate(row.timestamp),
      },
    ];
  return [
    { label: 'Chargeback ID', width: 120, mono: true, render: (row) => row.id },
    { label: 'Merchant', render: (row) => row.merchant },
    {
      label: 'Amount',
      width: 120,
      mono: true,
      render: (row) => paymentMoney(row.amount),
    },
    { label: 'Dispute reason', width: 200, render: (row) => row.reason },
    {
      label: 'Status',
      width: 130,
      render: (row) => <PaymentBadge status={row.status} />,
    },
    {
      label: 'Filing date',
      width: 130,
      render: (row) => paymentDate(row.timestamp),
    },
    {
      label: 'Resolution date',
      width: 144,
      render: (row) => (row.resolvedAt ? paymentDate(row.resolvedAt) : '—'),
    },
  ];
}
const menus: Record<
  OperationalPaymentTab,
  readonly PaymentMenuOption<OperationalPaymentAction>[]
> = {
  failed: [
    {
      action: 'transaction',
      label: 'View transaction details',
      icon: FileText,
    },
    { action: 'retry', label: 'Retry payment', icon: RotateCw },
    { action: 'cancel', label: 'Cancel retry', icon: CircleX },
  ],
  pending: [
    { action: 'flag', label: 'Flag payment', icon: Flag },
    { action: 'csv', label: 'Export as CSV', icon: FileSpreadsheet },
    { action: 'delete', label: 'Delete', icon: Trash2 },
  ],
  refunds: [
    { action: 'pdf', label: 'Export as PDF', icon: FileText },
    { action: 'csv', label: 'Export as CSV', icon: FileSpreadsheet },
    { action: 'delete', label: 'Delete', icon: Trash2 },
  ],
  chargebacks: [
    {
      action: 'transaction',
      label: 'Open original transaction',
      icon: FileText,
    },
    { action: 'merchant', label: 'Open merchant profile', icon: Store },
    { action: 'delete', label: 'Delete', icon: Trash2 },
  ],
};
export function PaymentOperationsTable({
  tab,
  rows,
  sort,
  onSort,
  selected,
  onSelect,
  onSelectPage,
  onAction,
}: {
  tab: OperationalPaymentTab;
  rows: OperationalPayment[];
  sort: PaymentSort | null;
  onSort: (key: PaymentSort['key']) => void;
  selected: ReadonlySet<string>;
  onSelect: (id: string, value: boolean) => void;
  onSelectPage: (value: boolean) => void;
  onAction: (action: OperationalPaymentAction, row: OperationalPayment) => void;
}) {
  return (
    <PaymentDataTable
      rows={rows}
      columns={columnsFor(tab)}
      label={`${tab} table`}
      className={`ap-operations-table ap-${tab}-table`}
      sort={sort}
      onSort={onSort}
      selection={
        tab === 'pending'
          ? {
              selected,
              onSelect,
              onSelectPage,
              label: 'Select visible pending payments',
            }
          : undefined
      }
      actions={(row) => (
        <PaymentRowMenu
          id={row.id}
          options={menus[tab]}
          onAction={(action) => onAction(action, row)}
        />
      )}
    />
  );
}
