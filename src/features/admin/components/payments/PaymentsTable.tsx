import {
  Eye,
  FileSpreadsheet,
  FileText,
  ReceiptText,
  Trash2,
} from 'lucide-react';
import { paymentDate, paymentMoney } from '../../lib/payments';
import type {
  PaymentRecord,
  PaymentSort,
  PaymentTab,
} from '../../types/payments';
import { PaymentBadge, PaymentSortButton } from './PaymentControls';
import { PaymentRowMenu } from './PaymentRowMenu';

export type PaymentAction = 'details' | 'csv' | 'pdf' | 'receipt' | 'delete';
function PaymentActions({
  row,
  onAction,
}: {
  row: PaymentRecord;
  onAction: (action: PaymentAction, row: PaymentRecord) => void;
}) {
  const options =
    row.kind === 'ledger'
      ? ([
          { action: 'details', label: 'View details', icon: Eye },
          { action: 'receipt', label: 'Download receipt', icon: ReceiptText },
          { action: 'delete', label: 'Delete', icon: Trash2 },
        ] as const)
      : ([
          { action: 'details', label: 'View details', icon: Eye },
          { action: 'csv', label: 'Export as CSV', icon: FileSpreadsheet },
          { action: 'pdf', label: 'Export as PDF', icon: FileText },
          { action: 'delete', label: 'Delete', icon: Trash2 },
        ] as const);
  return (
    <PaymentRowMenu<PaymentAction>
      id={row.id}
      options={options}
      onAction={(action) => onAction(action, row)}
    />
  );
}

export function PaymentsTable({
  rows,
  tab,
  sort,
  onSort,
  onAction,
}: {
  rows: PaymentRecord[];
  tab: PaymentTab;
  sort: PaymentSort | null;
  onSort: (key: PaymentSort['key']) => void;
  onAction: (action: PaymentAction, row: PaymentRecord) => void;
}) {
  const sortable = (label: string, key: PaymentSort['key']) => (
    <th
      scope="col"
      aria-sort={
        sort?.key === key
          ? sort.direction === 'asc'
            ? 'ascending'
            : 'descending'
          : 'none'
      }
    >
      <PaymentSortButton label={label} onClick={() => onSort(key)} />
    </th>
  );
  return (
    <div
      className="ap-table-scroll"
      role="region"
      aria-label={tab === 'ledger' ? 'Transactions table' : 'Settlements table'}
      tabIndex={0}
    >
      <table className="ap-table" data-kind={tab}>
        <colgroup>
          {(tab === 'ledger'
            ? [120, 194, 150, 120, 150, 120, 160, 58]
            : [120, 194, 130, 150, 130, 170, 120, 58]
          ).map((width, index) => (
            <col key={index} style={index === 1 ? undefined : { width }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            <th scope="col">ID</th>
            <th scope="col">
              {tab === 'ledger' ? 'Merchant name' : 'Merchant'}
            </th>
            {tab === 'ledger' ? (
              <>
                <th scope="col">Customer</th>
                {sortable('Amount', 'amount')}
                <th scope="col">Payment method</th>
                {sortable('Status', 'status')}
                {sortable('Timestamp', 'timestamp')}
              </>
            ) : (
              <>
                <th scope="col">Gross amount</th>
                {sortable('Fees deducted', 'fees')}
                <th scope="col">Net amount</th>
                {sortable('Settlement date', 'timestamp')}
                {sortable('Status', 'status')}
              </>
            )}
            <th scope="col">Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td className="ap-mono">{row.id}</td>
              <td>{row.merchant}</td>
              {tab === 'ledger' ? (
                <>
                  <td>{row.customer}</td>
                  <td className="ap-mono">{paymentMoney(row.amount)}</td>
                  <td>{row.method}</td>
                  <td>
                    <PaymentBadge status={row.status} />
                  </td>
                  <td>{paymentDate(row.timestamp, true)}</td>
                </>
              ) : (
                <>
                  <td className="ap-mono">{paymentMoney(row.amount)}</td>
                  <td className="ap-mono">{paymentMoney(row.fees ?? 0)}</td>
                  <td className="ap-mono">{paymentMoney(row.net ?? 0)}</td>
                  <td>{paymentDate(row.timestamp)}</td>
                  <td>
                    <PaymentBadge status={row.status} />
                  </td>
                </>
              )}
              <td className="ap-actions">
                <PaymentActions row={row} onAction={onAction} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
