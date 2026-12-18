import { ArrowRight } from 'lucide-react';
import { weeklyFlags } from '../../data/extended-payment-reports';
import { PaymentBadge } from './PaymentControls';
import { DetailCard, DetailList } from './PaymentDetailPrimitives';
import { ReportTable } from './ReportTable';
export function WeeklyReportContent({
  print = false,
  onFlag,
}: {
  print?: boolean;
  onFlag?: ((title: string) => void) | undefined;
}) {
  return (
    <>
      <div className="ap-weekly-summary">
        <DetailCard title="New flags">
          <div
            className="ap-weekly-flags"
            role="region"
            aria-label="Weekly new flags"
            tabIndex={0}
          >
            {weeklyFlags.map((flag) => (
              <button
                key={flag.merchant}
                type="button"
                onClick={() => onFlag?.(flag.merchant)}
              >
                <span>
                  <strong>Merchant: {flag.merchant}</strong>{' '}
                  <PaymentBadge status={flag.severity} />
                  {flag.description && <p>{flag.description}</p>}
                  {flag.age && <small>{flag.age}</small>}
                </span>
                <ArrowRight size={22} />
              </button>
            ))}
          </div>
        </DetailCard>
        <DetailCard title="Refund & Chargeback Rates">
          <div className="ap-weekly-rate-cards">
            {[
              { title: 'Total Refunds Initiated', value: '184' },
              { title: 'Refund Total Volume', value: '$47,230.00' },
            ].map((item) => (
              <div key={item.title}>
                <p>{item.title}</p>
                <strong>{item.value}</strong>
                <span className="ap-kpi-tag" data-tone="positive">
                  Normal
                </span>
              </div>
            ))}
          </div>
          <DetailList
            rows={[
              ['Total Chargebacks Dispute', '36'],
              ['Chargeback Volume', '$12,450.00'],
              ['Avg Resolution Time', '2.3 days'],
            ]}
          />
        </DetailCard>
      </div>
      <ReportTable table="weekly-revenue" print={print} />
      <ReportTable table="weekly-top" print={print} />
    </>
  );
}
