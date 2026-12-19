import { useState } from 'react';
import { Link } from 'react-router';
import { PaymentDataTable } from '../payments/PaymentDataTable';
import { PaymentPagination } from '../payments/PaymentControls';
import { StoreCard } from './StorePrimitives';
import { StoreBadge } from './StoreBadge';
import { storeCustomerPurchases } from '../../data/store-customers';
import { storeDate } from '../../lib/products-store';
import { paymentMoney } from '../../lib/payments';
export function StoreCustomerPurchases() {
  const [size, setSize] = useState(5);
  const [descending, setDescending] = useState<boolean | null>(null);
  const data = [...storeCustomerPurchases];
  if (descending !== null)
    data.sort((a, b) => (a.cents - b.cents) * (descending ? -1 : 1));
  return (
    <StoreCard
      title="Purchase History"
      aside={<span className="ps-neutral-tag">12 orders</span>}
      className="ps-customer-purchases"
    >
      <PaymentDataTable
        label="Customer purchase history table"
        className="ps-customer-purchase-table"
        rows={data.slice(0, size)}
        sort={
          descending === null
            ? null
            : { key: 'cents', direction: descending ? 'desc' : 'asc' }
        }
        onSort={() => setDescending((v) => (v === null ? false : !v))}
        columns={[
          {
            label: 'Order ID',
            width: 120,
            mono: true,
            render: (r) =>
              r.id !== 'ORD-2838' ? (
                <span title="Detailed reference not supplied">{r.id}</span>
              ) : (
                <Link
                  className="ps-text-button"
                  to={'/admin/products-store/orders/' + r.id}
                >
                  {r.id}
                </Link>
              ),
          },
          { label: 'Date', width: 150, render: (r) => storeDate(r.date) },
          {
            label: 'Items',
            width: 110,
            render: (r) => r.items + (r.items === 1 ? ' item' : ' items'),
          },
          {
            label: 'Value',
            width: 130,
            sort: 'cents',
            mono: true,
            render: (r) => paymentMoney(r.cents),
          },
          { label: 'Status', render: (r) => <StoreBadge status={r.status} /> },
        ]}
      />
      <PaymentPagination
        total={data.length}
        size={size}
        page={1}
        label="Customer purchase history"
        sizes={[5, 10, 25]}
        onPage={() => {}}
        onSize={setSize}
      />
      <p className="ps-inline-empty">
        Five supplied orders shown; the reference summary reports 12. Additional
        order details are unavailable.
      </p>
    </StoreCard>
  );
}
