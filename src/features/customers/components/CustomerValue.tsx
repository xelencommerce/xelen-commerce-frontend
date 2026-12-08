import { useCallback, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { DateRangePicker } from '@/components/common/DateRangePicker';
import { validRange } from '@/utils/date-range';
import clvChart from '@/assets/images/customers/clv-chart.svg';
export function CustomerValue({ reference }: { reference: boolean }) {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigationState: unknown = location.state;
  const [calendar, setCalendar] = useState(false);
  const close = useCallback(() => setCalendar(false), []);
  const period = ['weekly', 'monthly', 'custom'].includes(
    params.get('period') ?? '',
  )
    ? params.get('period')!
    : 'today';
  const candidate = {
    start: params.get('clvFrom') ?? '',
    end: params.get('clvTo') ?? '',
  };
  const range = validRange(candidate)
    ? candidate
    : { start: '2027-07-18', end: '2027-07-24' };
  return (
    <section
      className="customer-profile-card customer-value"
      aria-label="Customer lifetime value"
    >
      <header>
        <div>
          <h2>Customer Lifetime Value</h2>
          <strong>{reference ? '$4,827.50' : '—'}</strong>
        </div>
        <div className="customer-value-period" data-date-range-control>
          <div role="group" aria-label="Customer value period">
            {(['today', 'weekly', 'monthly', 'custom'] as const).map(
              (value) => (
                <button
                  type="button"
                  key={value}
                  aria-pressed={period === value}
                  aria-haspopup={value === 'custom' ? 'dialog' : undefined}
                  aria-expanded={value === 'custom' ? calendar : undefined}
                  onClick={() => {
                    if (value === 'custom') setCalendar((open) => !open);
                    else {
                      close();
                      const next = new URLSearchParams(params);
                      next.set('period', value);
                      setParams(next, { state: navigationState });
                    }
                  }}
                >
                  {value[0]!.toUpperCase() + value.slice(1)}
                </button>
              ),
            )}
          </div>
          {calendar && (
            <DateRangePicker
              value={range}
              today="2027-07-24"
              onClose={close}
              onApply={(value) => {
                const next = new URLSearchParams(params);
                next.set('period', 'custom');
                next.set('clvFrom', value.start);
                next.set('clvTo', value.end);
                setParams(next, { state: navigationState });
                close();
              }}
            />
          )}
        </div>
      </header>
      <dl className="customer-value-stats">
        <div>
          <dt>Total orders</dt>
          <dd>{reference ? '14' : '—'}</dd>
        </div>
        <div>
          <dt>Total spend</dt>
          <dd>{reference ? '$2481.50' : '—'}</dd>
        </div>
        <div>
          <dt>Avg order value</dt>
          <dd>{reference ? '$125.30' : '—'}</dd>
        </div>
      </dl>
      {reference ? (
        <>
          <figure className="customer-clv-chart">
            <img
              src={clvChart}
              width={697}
              height={244}
              alt="Sample customer lifetime value chart, Monday 18 through Sunday 24, with a green CLV trend and dashed merchant average."
            />
          </figure>
          <div className="customer-chart-legend">
            <span>
              <i />
              CLV trend
            </span>
            <span>
              <i />
              Merchant&apos;s average CLV
            </span>
          </div>
        </>
      ) : (
        <div className="customer-chart-empty">
          <h3>Customer analytics unavailable</h3>
          <p>No purchase analytics are included for this sample customer.</p>
        </div>
      )}
    </section>
  );
}
