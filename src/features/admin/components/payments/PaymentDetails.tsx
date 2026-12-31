import { ArrowRight } from 'lucide-react';
import { paymentDate, paymentMoney } from '../../lib/payments';
import type { PaymentRecord } from '../../types/payments';
import { PaymentBadge } from './PaymentControls';
import {
  DetailCard,
  DetailList,
  MerchantCard,
  Timeline,
  ItemisedTransactions,
} from './PaymentDetailPrimitives';

export function PaymentDetails({
  record,
  onUnavailable,
}: {
  record: PaymentRecord;
  onUnavailable: (title: string) => void;
}) {
  const settlement = record.kind === 'settlements';
  const fullReference = settlement
    ? record.id === 'STL-88453'
    : record.id === 'TXN-89453';
  const metrics: [string, string][] = settlement
    ? [
        ['Gross amount', paymentMoney(record.amount)],
        [
          'Fees deducted',
          record.fees === undefined
            ? 'Unavailable'
            : `-${paymentMoney(record.fees)}`,
        ],
        [
          'Net amount',
          record.net === undefined ? 'Unavailable' : paymentMoney(record.net),
        ],
      ]
    : [
        ['Amount', paymentMoney(record.amount)],
        ['Processing fee', fullReference ? '$9.92' : 'Unavailable'],
        ['Net to merchant', fullReference ? '$332.08' : 'Unavailable'],
      ];
  return (
    <div className="ap-details-grid">
      <div className="ap-details-main">
        <DetailCard title="Overview">
          <div className="ap-summary-metrics">
            {metrics.map(([title, value]) => (
              <div key={title}>
                <p>{title}</p>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          <DetailList
            rows={
              settlement
                ? [
                    ['Settlement date', paymentDate(record.timestamp)],
                    [
                      'Processing time',
                      fullReference ? '17h (2 business days)' : '—',
                    ],
                    [
                      'Batch reference',
                      fullReference ? 'BATCH-APX-88453-2027' : '—',
                    ],
                  ]
                : [
                    ['Transaction ID', record.id],
                    [
                      'Payment method',
                      fullReference
                        ? 'Credit card (Visa •••• 4242)'
                        : record.method,
                    ],
                    ['Processing fee rate', fullReference ? '2.9%' : '—'],
                    [
                      'Timestamp',
                      fullReference
                        ? '12 Jul 2027, 14:32:05 UTC'
                        : `${paymentDate(record.timestamp, true)} UTC`,
                    ],
                    [
                      'Reference ID',
                      fullReference ? 'REF-APX-89460-2027' : '—',
                    ],
                  ]
            }
          />
        </DetailCard>
        {record.reason && (
          <DetailCard title="Failure reason">
            <p>{record.reason}</p>
          </DetailCard>
        )}
        {settlement && fullReference ? (
          <ItemisedTransactions />
        ) : (
          <>
            <div className="ap-identity-grid">
              <MerchantCard record={record} onUnavailable={onUnavailable} />
              <DetailCard title="Customer">
                <div className="ap-person">
                  <span className="ap-person-initial">
                    {record.customer
                      ?.split(' ')
                      .map((value) => value[0])
                      .join('')
                      .slice(0, 2) ?? '—'}
                  </span>
                  <div>
                    <strong>{record.customer ?? 'Unavailable'}</strong>
                    {fullReference && <p>emma.wilson@email.com</p>}
                  </div>
                </div>
                <button
                  className="ap-text-button"
                  type="button"
                  onClick={() =>
                    onUnavailable('Customer profile for this transaction')
                  }
                >
                  View customer <ArrowRight size={22} />
                </button>
              </DetailCard>
            </div>
            {!fullReference && !settlement && (
              <DetailCard title="Risk flags attached">
                <p>No risk details are available for this transaction.</p>
              </DetailCard>
            )}
            {fullReference && (
              <DetailCard title="Risk flags attached" className="ap-risk-flags">
                <button
                  type="button"
                  className="ap-text-button ap-view-all"
                  onClick={() => onUnavailable('Risk Monitoring')}
                >
                  View all <ArrowRight size={22} />
                </button>
                {[
                  {
                    title: 'Card: Visa •••• 4242',
                    status: 'Critical' as const,
                    description:
                      'Same card used at 4 merchants within 10 minutes',
                    time: '2m ago',
                  },
                  {
                    title: 'Customer: Emma Wilson',
                    status: 'High' as const,
                    description: 'Billing and shipping countries do not match',
                    time: '15m ago',
                  },
                ].map((flag) => (
                  <button
                    type="button"
                    key={flag.title}
                    className="ap-risk-row"
                    onClick={() => onUnavailable(flag.title)}
                  >
                    <span>
                      <span>
                        {flag.title} <PaymentBadge status={flag.status} />
                      </span>
                      <small>{flag.description}</small>
                      <time>{flag.time}</time>
                    </span>
                    <ArrowRight size={22} />
                  </button>
                ))}
              </DetailCard>
            )}
          </>
        )}
      </div>
      <div className="ap-details-aside">
        {!fullReference && (
          <>
            {!settlement && (
              <DetailCard title="Associated order">
                <p>No linked order is available.</p>
              </DetailCard>
            )}
            <DetailCard
              title={settlement ? 'Settlement timeline' : 'Status history'}
            >
              <ol className="ap-timeline">
                <li>
                  <p>{record.status}</p>
                  <time dateTime={record.timestamp}>
                    {paymentDate(record.timestamp, true)} UTC
                  </time>
                </li>
              </ol>
            </DetailCard>
          </>
        )}
        {fullReference &&
          (settlement ? (
            <>
              <DetailCard title="Bank account destination">
                <DetailList
                  rows={[
                    ['Bank name', 'First National Bank'],
                    ['Account holder', 'Apex Retail Solutions Ltd'],
                    ['Account number', '****4821'],
                    ['Sort code', '**-**-42'],
                    ['IBAN', '****7821'],
                    ['Transfer status', <PaymentBadge status="Deposited" />],
                  ]}
                />
              </DetailCard>
              <DetailCard title="Fee breakdown" className="ap-fees">
                <DetailList
                  rows={[
                    ['Platform fee', '$95.68 (2.12%)'],
                    ['Payment processing', '$28.25 (0.63%)'],
                    ['Currency conversion', '$0.00'],
                    ['Chargeback reserve', '$7.15 (0.16%)'],
                    ['Total fees (2.90%)', '$131.08'],
                  ]}
                />
              </DetailCard>
              <MerchantCard record={record} onUnavailable={onUnavailable} />
              <Timeline settlement />
            </>
          ) : (
            <>
              <DetailCard title="Associated order">
                <DetailList
                  rows={[
                    ['Order ID', '#ORD-8842'],
                    ['Items', '3 items'],
                    ['Order total', '$342.00'],
                    ['Status', <PaymentBadge status="Fulfilled" />],
                  ]}
                />
                <button
                  type="button"
                  className="ap-text-button"
                  onClick={() => onUnavailable('Order #ORD-8842')}
                >
                  View order <ArrowRight size={22} />
                </button>
              </DetailCard>
              <Timeline settlement={false} />
            </>
          ))}
      </div>
    </div>
  );
}
