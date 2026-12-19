import { Eye, Trash2 } from 'lucide-react';
import {
  PaymentDataTable,
  type PaymentColumn,
} from '../payments/PaymentDataTable';
import { PaymentRowMenu } from '../payments/PaymentRowMenu';
import { paymentMoney } from '../../lib/payments';
import { storeTableConfig } from '../../data/store-tables';
import type {
  StoreRow,
  StoreSection,
  StoreSort,
  StoreSortKey,
} from '../../types/products-store';
import { storeDate } from '../../lib/products-store';
import { StoreBadge } from './StoreBadge';
export function StoreTable({
  section,
  rows,
  sort,
  onSort,
  onView,
  onDelete,
  onShare,
}: {
  section: StoreSection;
  rows: StoreRow[];
  sort: StoreSort | null;
  onSort: (key: StoreSortKey) => void;
  onView: (row: StoreRow) => void;
  onDelete: (row: StoreRow) => void;
  onShare: (link: string) => void;
}) {
  const columns: PaymentColumn<StoreRow, StoreSortKey>[] = storeTableConfig[
    section
  ].columns.map((col) => ({
    label: col.label,
    ...(col.width ? { width: col.width } : {}),
    ...(col.sort ? { sort: col.key } : {}),
    mono:
      col.mono ||
      col.format === 'money' ||
      col.format === 'number' ||
      col.format === 'stock',
    render: (row) => {
      const value = row[col.key];
      if (value === undefined) return '—';
      if (col.format === 'badge') return <StoreBadge status={String(value)} />;
      if (col.format === 'stock' && value === 0)
        return <StoreBadge status="Out of stock" />;
      if (col.format === 'money') return paymentMoney(Number(value));
      if (col.format === 'number' || col.format === 'stock')
        return Number(value).toLocaleString('en-US');
      if (col.key === 'shareLink')
        return (
          <button
            type="button"
            className="ps-text-button"
            onClick={() => onShare(String(value))}
          >
            {String(value)}
          </button>
        );
      if (col.key === 'date' || col.key === 'lastPurchase')
        return storeDate(String(value));
      if (
        (col.key === 'title' &&
          (section === 'catalogue' ||
            section === 'inventory' ||
            section === 'customers')) ||
        (col.key === 'id' && (section === 'orders' || section === 'returns'))
      )
        return (
          <button
            type="button"
            className="ps-text-button"
            onClick={() => onView(row)}
          >
            {String(value)}
          </button>
        );
      return String(value);
    },
  }));
  const noun =
    section === 'catalogue'
      ? 'product'
      : section === 'inventory'
        ? 'inventory'
        : section === 'orders'
          ? 'order'
          : section === 'customers'
            ? 'customer'
            : 'return';
  return (
    <PaymentDataTable
      rows={rows}
      columns={columns}
      sort={sort}
      onSort={onSort}
      label={storeTableConfig[section].title + ' table'}
      className={'ps-table ps-table-' + section}
      actions={(row) => (
        <PaymentRowMenu
          id={row.id}
          options={
            section === 'inventory'
              ? [{ action: 'view', label: 'View inventory details', icon: Eye }]
              : [
                  {
                    action: 'view',
                    label:
                      section === 'returns'
                        ? 'View return request'
                        : 'View ' + noun + ' details',
                    icon: Eye,
                  },
                  {
                    action: 'delete',
                    label:
                      section === 'returns'
                        ? 'Delete request'
                        : 'Delete ' + noun,
                    icon: Trash2,
                  },
                ]
          }
          onAction={(action) =>
            action === 'view' ? onView(row) : onDelete(row)
          }
        />
      )}
    />
  );
}
