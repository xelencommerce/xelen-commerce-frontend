import type { RiskFlag } from '../../types/payment-risk';
import { paymentDate } from '../../lib/payments';
import { PaymentBadge } from './PaymentControls';
import {
  DetailCard,
  DetailList,
  MerchantCard,
  ItemisedTransactions,
} from './PaymentDetailPrimitives';
export function PaymentRiskDetails({
  record,
  dismissal,
  onUnavailable,
}: {
  record: RiskFlag;
  dismissal: string | undefined;
  onUnavailable: (title: string) => void;
}) {
  const original = record.id === 'FLG-9021';
  return (
    <div className="ap-details-grid">
      <div className="ap-details-main">
        <DetailCard title="Overview">
          <div className="ap-summary-metrics">
            {[
              ['Flag ID', record.id],
              ['Severity', record.severity],
              ['Status', record.status],
            ].map(([title, value]) => (
              <div key={title}>
                <p>{title}</p>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          <DetailList
            rows={[
              ['Flag type', record.type],
              [
                'Trigger value',
                record.trigger + (original ? ' (threshold 8%)' : ''),
              ],
              ['Detection date', paymentDate(record.timestamp, true)],
            ]}
          />
        </DetailCard>
        {original ? (
          <ItemisedTransactions risk />
        ) : (
          <DetailCard title="Related transactions">
            <p>
              No linked transaction references were supplied for this sample.
            </p>
          </DetailCard>
        )}
        {dismissal && (
          <DetailCard title="Preview dismissal reason">
            <p>{dismissal}</p>
          </DetailCard>
        )}
      </div>
      <aside className="ap-details-aside">
        {original && (
          <DetailCard title="Merchant risk profile">
            <DetailList
              rows={[
                ['Risk score', '72 / 100'],
                ['Total flags (30 days)', '3'],
                ['Previous actions', '1 dismissed, 1 resolved'],
                ['Account status', <PaymentBadge status="Active" />],
              ]}
            />
          </DetailCard>
        )}
        <MerchantCard record={record} onUnavailable={onUnavailable} />
        {original && (
          <DetailCard title="Flag timeline">
            <ol className="ap-timeline ap-flag-timeline">
              {[
                ['Flag triggered', '15 Jul 2027, 09:34:12'],
                ['Auto-notification sent to merchant', '15 Jul 2027, 09:35:02'],
                ['Assigned to compliance manager', '15 Jul 2027, 10:00:00'],
              ].map(([title, date]) => (
                <li key={title}>
                  <p>{title}</p>
                  <time>{date}</time>
                </li>
              ))}
            </ol>
          </DetailCard>
        )}
      </aside>
    </div>
  );
}
