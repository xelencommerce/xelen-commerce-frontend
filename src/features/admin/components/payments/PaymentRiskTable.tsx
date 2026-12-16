import { Eye, Store, CircleX, Trash2 } from 'lucide-react';
import type { RiskFlag } from '../../types/payment-risk';
import type { RiskAction } from '../../hooks/use-payment-risk';
import { paymentDate } from '../../lib/payments';
import { PaymentDataTable, type PaymentColumn } from './PaymentDataTable';
import { PaymentBadge } from './PaymentControls';
import { PaymentRowMenu, type PaymentMenuOption } from './PaymentRowMenu';
const columns: PaymentColumn<RiskFlag>[] = [
  { label: 'Flag ID', width: 100, mono: true, render: (row) => row.id },
  { label: 'Merchant', render: (row) => row.merchant },
  { label: 'Flag type', width: 160, render: (row) => row.type },
  {
    label: 'Severity',
    width: 110,
    render: (row) => <PaymentBadge status={row.severity} />,
  },
  { label: 'Trigger value', width: 170, render: (row) => row.trigger },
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
const options: PaymentMenuOption<RiskAction>[] = [
  { action: 'details', label: 'View flag details', icon: Eye },
  { action: 'merchant', label: 'Open merchant profile', icon: Store },
  { action: 'dismiss', label: 'Dismiss flag', icon: CircleX },
  { action: 'delete', label: 'Delete', icon: Trash2 },
];
export function PaymentRiskTable({
  rows,
  onAction,
}: {
  rows: RiskFlag[];
  onAction: (action: RiskAction, row: RiskFlag) => void;
}) {
  return (
    <PaymentDataTable
      rows={rows}
      columns={columns}
      label="Risk flags table"
      className="ap-operations-table ap-risk-table"
      actions={(row) => (
        <PaymentRowMenu
          id={row.id}
          options={
            row.status === 'Dismissed'
              ? options.filter((option) => option.action !== 'dismiss')
              : options
          }
          onAction={(action) => onAction(action, row)}
        />
      )}
    />
  );
}
