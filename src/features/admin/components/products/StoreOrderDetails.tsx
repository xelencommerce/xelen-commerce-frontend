import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import sarah from '@/assets/images/products-store/sarah.webp';
import { StoreCard, StoreFacts } from './StorePrimitives';
import { StoreBadge } from './StoreBadge';
import {
  PaymentDataTable,
  type PaymentColumn,
} from '../payments/PaymentDataTable';
import { orderLineItems, orderTimeline } from '../../data/store-details';
import { storeDate } from '../../lib/products-store';
import { paymentMoney } from '../../lib/payments';
import type { StoreRow } from '../../types/products-store';
export function StoreOrderDetails({ row }: { row: StoreRow }) {
  const known = row.isReference && row.id === 'ORD-2838';
  const columns: PaymentColumn<(typeof orderLineItems)[number]>[] = [
    { label: 'SKU', width: 96, mono: true, render: (item) => item.sku },
    { label: 'Product name', render: (item) => item.product },
    { label: 'Variant', width: 110, render: (item) => item.variant },
    { label: 'Qty', width: 60, render: (item) => item.quantity },
    {
      label: 'Unit price',
      width: 100,
      mono: true,
      render: (item) => paymentMoney(item.price),
    },
    {
      label: 'Total',
      width: 100,
      mono: true,
      render: (item) => paymentMoney(item.price * item.quantity),
    },
  ];
  return (
    <div className="ps-order-grid">
      <div className="ps-order-main">
        <StoreCard title="Overview">
          <div className="ps-order-summary">
            {[
              [
                'Order total',
                row.amountCents === undefined
                  ? '—'
                  : paymentMoney(row.amountCents),
              ],
              ['Items', row.items + ' items'],
              ['Status', row.payment ?? '—'],
            ].map(([label, value]) => (
              <div key={label}>
                <p>{label}</p>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          <StoreFacts
            rows={[
              ['Order ID', row.id],
              [
                'Order date',
                storeDate(row.date) + (known ? ' · 10:23 AM' : ''),
              ],
              [
                'Fulfillment',
                <StoreBadge status={row.fulfillment ?? 'Unavailable'} />,
              ],
            ]}
          />
        </StoreCard>
        <StoreCard
          title="Line Items"
          aside={<span className="ps-neutral-tag">{row.items} items</span>}
        >
          {known ? (
            <PaymentDataTable
              rows={orderLineItems}
              columns={columns}
              label="Order line items"
              className="ps-line-items"
            />
          ) : (
            <p>No line-item reference supplied for this order.</p>
          )}
        </StoreCard>
        <StoreCard title="Fulfillment Timeline">
          {known ? (
            <ol className="ps-order-timeline">
              {orderTimeline.map(([title, date]) => (
                <li key={title}>
                  <strong>{title}</strong>
                  <span>{date}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p>No detailed timeline supplied for this order.</p>
          )}
        </StoreCard>
      </div>
      <aside className="ps-order-aside">
        <StoreCard title="Shipping Information">
          <StoreFacts
            rows={[
              ['Carrier', known ? 'FedEx Express' : '—'],
              ['Tracking number', known ? '1Z999AA10123456784' : '—'],
              [
                'Tracking status',
                <StoreBadge status={row.shipping ?? 'Unavailable'} />,
              ],
              ['Estimated delivery', known ? 'Jul 28, 2027' : '—'],
              ['Actual delivery', known ? 'Jul 27, 2027' : '—'],
              ['Shipping address', known ? '123 Oak St, Portland, OR' : '—'],
            ]}
          />
        </StoreCard>
        <StoreCard title="Customer">
          <div className="ps-order-customer">
            {known && <img src={sarah} alt="" />}
            <div>
              <strong>{row.customer}</strong>
              <p>{known ? 'sarah.johnson@email.com' : 'Email not supplied'}</p>
            </div>
          </div>
          <Link
            className="ps-customer-link"
            to={
              known
                ? '/admin/products-store/customers/CUS-10482'
                : '/admin/products-store?tab=customers'
            }
          >
            View customer {known ? 'profile' : 'list'}
            <ArrowRight size={23} />
          </Link>
        </StoreCard>
        <StoreCard title="Payment Record">
          <StoreFacts
            rows={[
              ['Payment method', known ? 'Visa •••• 4242' : '—'],
              ['Transaction ID', known ? 'TXN-8847291' : '—'],
              ['Payment date', known ? 'Jul 25, 2027' : '—'],
              [
                'Payment status',
                <StoreBadge status={row.payment ?? 'Unavailable'} />,
              ],
              ['Processor', known ? 'Stripe' : '—'],
              [
                'Amount paid',
                row.amountCents === undefined
                  ? '—'
                  : paymentMoney(row.amountCents),
              ],
            ]}
          />
        </StoreCard>
        <StoreCard title="Returns & Refunds">
          <StoreFacts
            rows={[
              ['Return status', known ? 'No returns filed' : 'Not supplied'],
              ['Refund amount', '—'],
            ]}
          />
        </StoreCard>
      </aside>
    </div>
  );
}
