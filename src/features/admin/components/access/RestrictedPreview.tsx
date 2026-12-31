import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ArrowLeft, Menu } from 'lucide-react';
import { RecordsTable } from '@/components/common/RecordsTable';
import { MasterDashboardContent } from '../dashboard/MasterDashboardContent';
import { fixedBentoSnapshot } from '../../data/master-dashboard';
import { merchantProfileReference } from '../../data/merchant-profile';
import type { DashboardSnapshot } from '../../types/dashboard';
import { restricted } from './directory';

// The region-specific display records belong to the Sarah Chen preview in frame 2287:44295.
// Keep the full platform lists and account permissions out of this preview.
const names = [
  'Merchant: Voltera Systems',
  'Txn: #TX-902341',
  'Merchant: Casa Moda',
  'Txn: #TX-802312',
  'Merchant: Doha Express',
  'Merchant: Maison Verte',
  'Txn: #TX-441998',
  'Merchant: Apex Retail',
];
const values: Record<string, string> = {
  active: '463',
  transactions: '36,870',
  failed: '1.4%',
  tickets: '14',
  kyc: '5',
};
const regional: DashboardSnapshot = {
  ...fixedBentoSnapshot,
  metrics: fixedBentoSnapshot.metrics.map((metric) => ({
    ...metric,
    value: values[metric.id] ?? '—',
    description:
      metric.id === 'transactions'
        ? 'Up 4.7% vs last period'
        : metric.id === 'tickets'
          ? 'Up 2'
          : metric.description,
  })),
  alerts: fixedBentoSnapshot.alerts
    .slice(0, names.length)
    .map((alert, i) => ({ ...alert, title: names[i]! })),
  refundVolume: 4870,
  chargebackRate: 0.38,
  settlements: [
    { status: 'Pending', count: 58, amount: 78215 },
    { status: 'Processing', count: 27, amount: 42890 },
  ],
  paymentDistribution: [
    { label: 'Pending', count: 58, amount: 78215, tone: 'positive', value: 68 },
    { label: 'Processing', count: 27, amount: 42890, tone: 'info', value: 32 },
  ],
};
const merchants = restricted.slice(1).map((row) => row.slice(1));
const sections = [
  'Merchant Management',
  'Master dashboard',
  'Payments & Finances',
] as const;
const emptyMessages = [
  'Merchants will appear here once they join from a country you manage.',
  'Metrics and charts will appear once merchants from your regions join.',
  'Transactions will appear here once merchants in your regions start selling.',
];
export function RestrictedPreview({
  exit,
  onMenu,
}: {
  exit: () => void;
  onMenu: () => void;
}) {
  const [params, setParams] = useSearchParams();
  const [alert, setAlert] = useState('');
  const panel = useRef<HTMLElement>(null);
  function inspect(title: string) {
    setAlert(title);
    requestAnimationFrame(() => panel.current?.focus());
  }
  const [merchant, setMerchant] = useState<string[]>();
  const section = Math.max(
    0,
    sections.findIndex((item) => item === params.get('section')),
  );
  const empty = params.has('empty');
  function change(i: number, zero = empty) {
    const next = new URLSearchParams(params);
    next.set('section', sections[i]!);
    if (zero) next.set('empty', '1');
    else next.delete('empty');
    setParams(next);
    setAlert('');
    setMerchant(undefined);
  }
  const title = merchant ? 'Merchant Details' : sections[section];
  const display =
    section === 2
      ? 'Track transactions, settlements and disputes in your regions.'
      : section === 1
        ? empty
          ? 'Good morning, Sarah. Here are your regions today.'
          : 'Good morning, Sarah. Here’s Europe and Middle East today.'
        : empty
          ? 'Review, verify and manage merchants in your regions.'
          : 'Review, verify and manage merchants in Europe and Middle East.';
  const show = (row: string[]) =>
    row[0] === merchantProfileReference.name ? (
      <Link
        className="ws-link"
        to={
          '/admin/merchants/' +
          merchantProfileReference.id +
          '?preview=regional'
        }
      >
        View
      </Link>
    ) : (
      <button className="ws-link" onClick={() => setMerchant(row)}>
        View
      </button>
    );
  const tickets = merchantProfileReference.tickets.filter(
    (ticket) => !ticket.resolved,
  );
  const current = regional.alerts.find((r) => r.title === alert);
  return (
    <>
      <div className="ws-actions ws-preview">
        <button className="ws-link" onClick={exit}>
          <ArrowLeft size={18} />
          Exit restricted view preview
        </button>
        <select
          className="ws-select"
          aria-label="Preview section"
          value={section}
          onChange={(e) => change(Number(e.target.value))}
        >
          {sections.map((name, i) => (
            <option value={i} key={name}>
              {name}
            </option>
          ))}
        </select>
        {section !== 2 && (
          <label className="ws-check">
            <input
              type="checkbox"
              checked={empty}
              onChange={() => change(section, !empty)}
            />
            Preview empty regions
          </label>
        )}
      </div>
      <header className="ws-heading">
        <button
          className="ws-mobile"
          aria-label="Open navigation"
          onClick={onMenu}
        >
          <Menu />
        </button>
        <div>
          <h1>{title}</h1>
          <p>{merchant?.[0] ?? display}</p>
        </div>
      </header>
      {merchant ? (
        <section className="ws-card ws-form">
          <button className="ws-link" onClick={() => setMerchant(undefined)}>
            Back to merchants
          </button>
          <dl className="ws-pairs">
            {restricted[0]!.slice(2).map((label, i) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{merchant[i + 1]}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : empty || section === 2 ? (
        <section className="ws-card ws-empty">
          <h2>
            {section === 2
              ? 'No transactions in your regions yet'
              : 'No merchants in your regions yet'}
          </h2>
          <p>{emptyMessages[section]}</p>
        </section>
      ) : section === 0 ? (
        <RecordsTable
          key="restricted"
          title="All Merchants"
          description="508 merchants in your regions"
          placeholder="Search merchants..."
          columns={restricted[0]!.slice(1)}
          rows={merchants}
          empty="No merchants match your search. Try another name."
          actions={show}
        />
      ) : (
        <>
          <MasterDashboardContent
            bento
            snapshot={regional}
            gmv={{
              title: 'GMV',
              value: '$512K',
              previous: '$489K',
              change: '+4.7%',
            }}
            onAction={inspect}
            onView={inspect}
          />
          <RecordsTable
            title="Recent merchant activity"
            columns={['Merchant name', 'Status change', 'Plan', 'Date']}
            rows={[
              [
                'Apex Retail Solutions',
                'Onboarded',
                'Enterprise',
                'Oct 24, 2027',
              ],
              ['Lumière Media', 'Onboarded', 'Pro', 'Oct 24, 2027'],
              ['Zenit Elektronik', 'Suspended', 'Basic', 'Oct 23, 2027'],
              ['Casa Moda', 'Upgraded', 'Scale', 'Oct 23, 2027'],
              ['Gulf Freight Co.', 'Upgraded', 'Enterprise', 'Oct 22, 2027'],
              ['Oslo Soft', 'Suspended', 'Pro', 'Oct 22, 2027'],
            ]}
            actions={(row) => show(merchants.find((m) => m[0] === row[0])!)}
          />
          {alert && (
            <section
              ref={panel}
              tabIndex={-1}
              className="ws-card ws-form"
              aria-label={alert}
            >
              <button className="ws-link" onClick={() => setAlert('')}>
                Close
              </button>
              {current ? (
                <>
                  <h2>{current.title}</h2>
                  <p>
                    {current.description} · {current.severity} · {current.time}
                  </p>
                </>
              ) : alert === 'Review KYC' ? (
                <RecordsTable
                  key="kyc"
                  title={alert}
                  rows={merchants.filter((row) => row[2] === 'Pending')}
                  columns={restricted[0]!.slice(1)}
                  actions={show}
                />
              ) : alert === 'Open support tickets' ? (
                <RecordsTable
                  key="tickets"
                  title={alert}
                  columns={['Ticket ID', 'Merchant', 'Subject', 'Status']}
                  rows={tickets.map((t) => [
                    t.id,
                    merchantProfileReference.name,
                    t.subject,
                    t.status,
                  ])}
                />
              ) : (
                <RecordsTable
                  key={alert}
                  title={alert}
                  filter="Severity"
                  columns={['Alert', 'Description', 'Severity', 'Time']}
                  rows={regional.alerts
                    .filter(
                      (a) =>
                        alert === 'Risk alerts' || a.title.startsWith('Txn:'),
                    )
                    .map((a) => [a.title, a.description, a.severity, a.time])}
                />
              )}
            </section>
          )}
        </>
      )}
    </>
  );
}
