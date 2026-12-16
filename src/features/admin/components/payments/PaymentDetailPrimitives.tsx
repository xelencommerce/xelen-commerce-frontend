import { useState, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import storeMark from '@/assets/images/merchant/store-mark.png';
import {
  settlementHistory,
  settlementItems,
  transactionHistory,
} from '../../data/payments';
import { paymentDate, paymentMoney } from '../../lib/payments';
import type { PaymentRecord } from '../../types/payments';
import {
  PaymentBadge,
  PaymentPagination,
  PaymentSortButton,
} from './PaymentControls';
const riskTransactionDates: Record<string, string> = {
  'TXN-89481': '2027-07-08',
  'TXN-89482': '2027-07-08',
  'TXN-89483': '2027-07-09',
  'TXN-89484': '2027-07-09',
};
export function DetailCard({
  title,
  children,
  className = '',
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`dashboard-card ap-detail-card ${className}`}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}
export function DetailList({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="ap-detail-list">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
export function MerchantCard({
  record,
  onUnavailable,
}: {
  record: Pick<PaymentRecord, 'merchant'>;
  onUnavailable: (title: string) => void;
}) {
  const apex = record.merchant === 'Apex Retail Solutions';
  return (
    <DetailCard title="Merchant">
      <div className="ap-person">
        {apex ? (
          <img src={storeMark} alt="Apex Retail store" />
        ) : (
          <span className="ap-person-initial">
            {record.merchant.slice(0, 1)}
          </span>
        )}
        <div>
          <strong>{record.merchant}</strong>
          {apex && <p>#ACC-B829-014</p>}
        </div>
      </div>
      {apex ? (
        <Link
          className="ap-text-button"
          to="/admin/merchants/REF-MERCHANT-0001"
        >
          View merchant profile <ArrowRight size={22} />
        </Link>
      ) : (
        <button
          type="button"
          className="ap-text-button"
          onClick={() => onUnavailable('Merchant profile')}
        >
          View merchant profile <ArrowRight size={22} />
        </button>
      )}
    </DetailCard>
  );
}
export function Timeline({ settlement }: { settlement: boolean }) {
  return (
    <DetailCard title={settlement ? 'Settlement timeline' : 'Status history'}>
      <ol className="ap-timeline">
        {(settlement ? settlementHistory : transactionHistory).map(
          ([label, date]) => (
            <li key={label}>
              <p>{label}</p>
              <time>{date}</time>
            </li>
          ),
        )}
      </ol>
    </DetailCard>
  );
}

export function ItemisedTransactions({ risk = false }: { risk?: boolean }) {
  const [size, setSize] = useState(9);
  const [page, setPage] = useState(1);
  const [ascending, setAscending] = useState<boolean | null>(null);
  const rows =
    ascending === null
      ? settlementItems
      : [...settlementItems].sort(
          (a, b) => (ascending ? 1 : -1) * a.id.localeCompare(b.id),
        );
  return (
    <DetailCard
      title={risk ? 'Related transactions' : 'Itemised transactions'}
      className="ap-itemised"
    >
      <span className="ap-count">23 total</span>
      <div
        className="ap-table-scroll"
        role="region"
        aria-label="Itemised transactions table"
        tabIndex={0}
      >
        <table className="ap-table ap-items-table">
          <colgroup>
            {[130, 247, 120, 149, 130, 120].map((width, index) => (
              <col key={index} style={index === 1 ? undefined : { width }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th
                scope="col"
                aria-sort={
                  ascending === null
                    ? 'none'
                    : ascending
                      ? 'ascending'
                      : 'descending'
                }
              >
                <PaymentSortButton
                  label="ID"
                  onClick={() => setAscending((value) => !value)}
                />
              </th>
              <th scope="col">Customer</th>
              <th scope="col">Amount</th>
              <th scope="col">Method</th>
              <th scope="col">Date</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice((page - 1) * size, page * size).map((row) => (
              <tr key={row.id}>
                <td className="ap-mono">{row.id}</td>
                <td>{row.customer}</td>
                <td className="ap-mono">{paymentMoney(row.amount)}</td>
                <td>{row.method}</td>
                <td>
                  {paymentDate(
                    risk
                      ? (riskTransactionDates[row.id] ?? row.timestamp)
                      : row.timestamp,
                  )}
                </td>
                <td>
                  <PaymentBadge status={row.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <PaymentPagination
        total={rows.length}
        page={page}
        size={size}
        sizes={[9, 10, 25]}
        label="Itemised transactions"
        onPage={setPage}
        onSize={(value) => {
          setSize(value);
          setPage(1);
        }}
      />
    </DetailCard>
  );
}
