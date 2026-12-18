import { useState } from 'react';
import {
  PaymentDataTable,
  type PaymentColumn,
} from '../payments/PaymentDataTable';
import { PaymentPagination } from '../payments/PaymentControls';
import { StoreCard } from './StorePrimitives';
import { StoreBadge } from './StoreBadge';
import {
  productPriceHistory,
  inventoryHistory,
} from '../../data/store-details';
import { paymentMoney } from '../../lib/payments';
import { storeDate } from '../../lib/products-store';
import { useStore } from '../../lib/store-context';
import type { StoreRow } from '../../types/products-store';
type History = {
  id: string;
  date: string;
  adjustment?: string;
  change?: number;
  total?: number;
  actor: string;
  reason: string;
  previous?: number | null;
  next?: number;
};
export function StoreHistory({
  row,
  known,
}: {
  row: StoreRow;
  known: boolean;
}) {
  const inventory = row.kind === 'inventory';
  const { history } = useStore();
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(5);
  const [direction, setDirection] = useState<'asc' | 'desc'>('desc');
  const data: History[] = inventory
    ? [...(history[row.id] ?? []), ...(known ? inventoryHistory : [])].map(
        (item, index) => ({ ...item, id: 'stock-' + index }),
      )
    : known
      ? productPriceHistory
      : [];
  const sorted = [...data].sort(
    (a, b) => a.date.localeCompare(b.date) * (direction === 'desc' ? -1 : 1),
  );
  const current = Math.min(page, Math.max(1, Math.ceil(data.length / size)));
  const columns: PaymentColumn<History, 'date'>[] = [
    {
      label: 'Date',
      width: inventory ? 160 : 180,
      sort: 'date',
      render: (item) => storeDate(item.date),
    },
    ...(inventory
      ? [
          {
            label: 'Adjustment',
            width: 160,
            render: (item: History) => <StoreBadge status={item.adjustment!} />,
          },
          {
            label: 'Qty change',
            width: 140,
            mono: true,
            render: (item: History) =>
              (item.change! > 0 ? '+' : '') + item.change,
          },
          {
            label: 'New total',
            width: 140,
            mono: true,
            render: (item: History) => item.total,
          },
        ]
      : [
          {
            label: 'Previous price',
            width: 170,
            mono: true,
            render: (item: History) =>
              item.previous == null ? '—' : paymentMoney(item.previous),
          },
          {
            label: 'New price',
            width: 170,
            mono: true,
            render: (item: History) => paymentMoney(item.next!),
          },
        ]),
    {
      label: 'Changed by',
      width: inventory ? 180 : 220,
      render: (item) => item.actor,
    },
    { label: 'Reason', render: (item) => item.reason },
  ];
  const title = inventory ? 'Inventory History Log' : 'Pricing History';
  return (
    <StoreCard
      title={title}
      aside={
        <span className="ps-neutral-tag">
          {data.length} {inventory ? 'entries' : 'changes'}
        </span>
      }
      className="ps-history"
    >
      <PaymentDataTable
        rows={sorted.slice((current - 1) * size, current * size)}
        columns={columns}
        sort={{ key: 'date', direction }}
        onSort={() =>
          setDirection((value) => (value === 'desc' ? 'asc' : 'desc'))
        }
        label={title + ' table'}
        className="ps-history-table"
      />
      {!data.length && (
        <p>No reference history was supplied for this sample.</p>
      )}
      <PaymentPagination
        label={title}
        total={data.length}
        page={current}
        size={size}
        sizes={[5, 10, 25]}
        onPage={setPage}
        onSize={(value) => {
          setSize(value);
          setPage(1);
        }}
      />
    </StoreCard>
  );
}
