import { paymentMoney, paymentDate } from '../../lib/payments';
import type { PaymentQueryRow } from '../../types/payments';
export function PaymentSamplePrint({
  record,
}: {
  record: PaymentQueryRow & { kind: string };
}) {
  const label =
    record.kind === 'settlements'
      ? 'Settlement'
      : record.kind === 'refunds'
        ? 'Refund'
        : record.kind === 'chargebacks'
          ? 'Chargeback'
          : 'Payment';
  const rows = [
    ['Merchant', record.merchant],
    ['Amount', paymentMoney(record.amount)],
    ['Status', record.status],
    ['Date (UTC)', paymentDate(record.timestamp)],
    ...(record.customer ? [['Customer', record.customer]] : []),
    ...(record.originalTransaction
      ? [['Original transaction', record.originalTransaction]]
      : []),
    ...(record.reason ? [['Reason', record.reason]] : []),
    ...(record.initiatedBy ? [['Initiated by', record.initiatedBy]] : []),
    ...(record.fees !== undefined ? [['Fees', paymentMoney(record.fees)]] : []),
    ...(record.net !== undefined
      ? [['Net amount', paymentMoney(record.net)]]
      : []),
  ];
  return (
    <section className="ap-print-only">
      <h1>
        {label} sample — {record.id}
      </h1>
      <p>
        Figma reference only. Not a receipt, bank statement or financial record.
      </p>
      <dl>
        {rows.map(([title, value]) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
