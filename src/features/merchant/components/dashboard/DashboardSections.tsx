import {
  appointments,
  offers,
  supportHistory,
  supportMetrics,
  activityPoints,
  revenuePoints,
  monthlyCustomers,
  acquisitionPoints,
  conversionPoints,
  monthLabels,
  weekLabels,
  inboxChannels,
  leadStages,
} from '../../data/dashboard-fixtures';
import { BarChart, Donut, Gauge, LineChart } from './Charts';
import { ChannelIcon, ChannelPerformance, StoreLinkCard } from './StoreCards';
import { Badge, MerchantButton, MerchantCard, MetricCard } from './Primitives';
import { SampleTable } from './SampleTable';
import type {
  DashboardSection,
  MerchantDashboardData,
  SampleAction,
  WidgetId,
} from '../../types/dashboard';
function InboxCard({
  onAction,
  readOnly,
}: {
  onAction: SampleAction;
  readOnly: boolean;
}) {
  return (
    <MerchantCard className="md-inbox">
      <header>
        <h3>Unified inbox</h3>
        <Badge>21 unread</Badge>
      </header>
      <ul>
        {inboxChannels.map((channel) => (
          <li key={channel.label}>
            <ChannelIcon name={channel.icon} />
            <span>{channel.label}</span>
            <Badge tone={channel.count ? 'info' : 'neutral'}>
              {channel.count ? `${channel.count} unread` : 'No new'}
            </Badge>
          </li>
        ))}
      </ul>
      <MerchantButton
        disabled={readOnly}
        onClick={() => onAction('Unified inbox')}
      >
        Open inbox
      </MerchantButton>
    </MerchantCard>
  );
}
function LeadsCard() {
  return (
    <MerchantCard className="md-leads">
      <h3>Leads pipeline</h3>
      <div className="md-lead-stages">
        {leadStages.map((stage) => (
          <div key={stage.label}>
            <span>{stage.label}</span>
            <strong>{stage.value}</strong>
            <div className="md-progress">
              <i style={{ width: '70%' }} />
            </div>
          </div>
        ))}
      </div>
      <p>Lead → customer: 18.8% · from DMs, comments and link visits</p>
    </MerchantCard>
  );
}
function BookingFunnel() {
  return (
    <MerchantCard className="md-funnel">
      <h3>Booking funnel</h3>
      <dl>
        {[
          { label: 'Share link visits', value: '4,820', percent: 100 },
          { label: 'Viewed offer page', value: '2,160', percent: 45 },
          { label: 'Started booking', value: '410', percent: 8.5 },
          { label: 'Booked & paid', value: '200', percent: 4.1 },
        ].map((row) => (
          <div key={row.label}>
            <dt>{row.label}</dt>
            <dd>
              <span className="md-progress">
                <i style={{ width: `${row.percent}%` }} />
              </span>
              <strong>{row.value}</strong>
              <span>{row.percent}%</span>
            </dd>
          </div>
        ))}
      </dl>
      <p>Link visit → paid booking: 4.1% (↑ 0.6% vs last week)</p>
    </MerchantCard>
  );
}
function ConversionStore() {
  return (
    <MerchantCard className="md-conversion-card">
      <h3>Store conversion</h3>
      <div className="md-conversion-summary">
        <Gauge value="3.8%" />
        <dl>
          <div>
            <dt>Visitors</dt>
            <dd>32,450</dd>
          </div>
          <div>
            <dt>Purchases</dt>
            <dd>1,233</dd>
          </div>
        </dl>
      </div>
      <p>6-month history</p>
      <BarChart
        compact
        label="Store conversion history"
        max={100}
        points={[60, 72, 48, 83, 78, 66].map((value, i) => ({
          label: monthLabels[i]!,
          value,
        }))}
      />
    </MerchantCard>
  );
}
function AddToCart() {
  return (
    <MerchantCard className="md-conversion-card">
      <MetricCardContent
        label="Add-to-cart rate"
        value="12.4%"
        description="↑ 1.2% vs last month"
      />
      <div className="md-mini-stats">
        <div>
          <span>Add to cart</span>
          <strong>1,245</strong>
        </div>
        <div>
          <span>Checkouts</span>
          <strong>18</strong>
        </div>
        <div>
          <span>Avg. cart</span>
          <strong>$127.40</strong>
        </div>
      </div>
      <p>Add-to-cart rate, last 6 months</p>
      <BarChart
        compact
        max={50}
        label="Add-to-cart history"
        points={[46, 41, 38, 36, 35, 34].map((value, i) => ({
          label: monthLabels[i]!,
          value,
        }))}
      />
    </MerchantCard>
  );
}
function MetricCardContent({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description: string;
}) {
  return (
    <>
      <h3>{label}</h3>
      <strong className="md-inline-value">
        {value} <span className="md-inline-arrow">↗</span>
      </strong>
      <p>{description}</p>
    </>
  );
}
function CheckoutCard() {
  return (
    <MerchantCard className="md-checkout">
      <header>
        <h3>Checkout abandonment</h3>
        <Badge tone="positive">Improving</Badge>
      </header>
      <div className="md-checkout-donut">
        <svg
          viewBox="0 0 180 180"
          role="img"
          aria-label="Checkout abandonment: 68.2%. Illustrative reference arc."
        >
          <circle
            cx="90"
            cy="90"
            r="76"
            fill="none"
            stroke="#e4e4e4"
            strokeWidth="16"
          />
          <circle
            cx="90"
            cy="90"
            r="76"
            fill="none"
            stroke="#3cb46e"
            strokeWidth="16"
            pathLength="100"
            strokeDasharray="8 100"
            transform="rotate(-90 90 90)"
          />
        </svg>
        <div>
          <strong>68.2%</strong>
          <span>of checkouts</span>
        </div>
      </div>
      <p className="md-checkout-change">
        <span>↗</span>3.3% vs last month
      </p>
      <div className="md-mini-stats">
        <div>
          <span>Abandoned carts</span>
          <strong>2,791</strong>
        </div>
        <div>
          <span>Avg. cart value</span>
          <strong>$142.30</strong>
        </div>
      </div>
    </MerchantCard>
  );
}

export function DashboardSections({
  layout,
  data,
  onAction,
  readOnly,
}: {
  layout: DashboardSection[];
  data: MerchantDashboardData;
  onAction: SampleAction;
  readOnly: boolean;
}) {
  function widget(id: WidgetId) {
    switch (id) {
      case 'store-link':
        return <StoreLinkCard onAction={onAction} readOnly={readOnly} />;
      case 'channels':
        return <ChannelPerformance onAction={onAction} readOnly={readOnly} />;
      case 'revenue-kpis':
        return (
          <div className="md-metric-row md-full-width">
            {data.revenue.map((metric) => (
              <MetricCard key={metric.label} metric={metric} />
            ))}
          </div>
        );
      case 'revenue-chart':
        return (
          <MerchantCard className="md-revenue-chart">
            <h3>
              {data.view === 'retail'
                ? 'Revenue Over Time'
                : 'Revenue over time'}
            </h3>
            <LineChart
              label="Revenue over time"
              points={revenuePoints}
              labels={revenuePoints.map((point) => point.label)}
            />
          </MerchantCard>
        );
      case 'revenue-category':
        return (
          <MerchantCard className="md-revenue-category">
            <h3>
              {data.view === 'retail'
                ? 'Revenue by category'
                : 'Revenue by offer type'}
            </h3>
            <Donut
              label="Revenue distribution"
              segments={data.categories}
              illustrative
            />
          </MerchantCard>
        );
      case 'activity-chart':
        return (
          <MerchantCard className="md-activity-chart">
            <h3>{data.activity.label}</h3>
            <strong className="md-activity-value">{data.activity.value}</strong>
            <p>{data.activity.description}</p>
            <LineChart
              compact
              label={data.activity.label}
              max={300}
              points={activityPoints}
              labels={weekLabels}
            />
          </MerchantCard>
        );
      case 'activity-stats':
        return (
          <div className="md-activity-stats">
            {data.activityStats.map((metric) => (
              <MetricCard key={metric.label} metric={metric} />
            ))}
          </div>
        );
      case 'appointments':
        return (
          <SampleTable
            data={appointments}
            onAction={onAction}
            readOnly={readOnly}
          />
        );
      case 'offers':
        return (
          <SampleTable data={offers} onAction={onAction} readOnly={readOnly} />
        );
      case 'funnel':
        return <BookingFunnel />;
      case 'customer-total':
        return (
          <MerchantCard className="md-customer-total">
            <h3>Total unique customers</h3>
            <strong className="md-activity-value">4,286</strong>
            <p>↑ 6.1% vs previous period</p>
            <BarChart
              label="Unique customers by month"
              points={monthlyCustomers}
            />
          </MerchantCard>
        );
      case 'customer-returning':
        return (
          <MerchantCard className="md-customers-returning">
            <h3>New vs. returning customers</h3>
            <Donut
              label="New vs. returning customers"
              center="68%"
              subtitle="New"
              segments={[
                { label: 'New', value: 68, color: '#3cb46e' },
                { label: 'Returning', value: 32, color: '#355dbc' },
              ]}
            />
            <div className="md-mini-stats">
              <div>
                <span>New customers</span>
                <strong>2,140</strong>
                <Badge tone="positive">+14%</Badge>
              </div>
              <div>
                <span>Returning customers</span>
                <strong>1,006</strong>
                <Badge tone="positive">+21%</Badge>
              </div>
            </div>
          </MerchantCard>
        );
      case 'customer-acquisition':
        return (
          <MerchantCard className="md-full-width">
            <h3>Customer acquisition</h3>
            <LineChart
              label="Customer acquisition"
              color="blue"
              points={acquisitionPoints}
              max={400}
              labels={weekLabels}
            />
          </MerchantCard>
        );
      case 'conversion-store':
        return <ConversionStore />;
      case 'conversion-cart':
        return <AddToCart />;
      case 'conversion-checkout':
        return <CheckoutCard />;
      case 'conversion-trend':
        return (
          <MerchantCard className="md-full-width">
            <h3>Conversion trend</h3>
            <LineChart
              label="Conversion trend"
              percent
              points={conversionPoints}
              max={6}
              labels={weekLabels}
            />
          </MerchantCard>
        );
      case 'inbox':
        return <InboxCard onAction={onAction} readOnly={readOnly} />;
      case 'leads':
        return <LeadsCard />;
      case 'payment-kpis':
        return (
          <div className="md-payment-metrics md-full-width">
            {data.payment.map((metric) => (
              <MetricCard key={metric.label} metric={metric} />
            ))}
          </div>
        );
      case 'support-kpis':
        return (
          <div className="md-metric-row md-full-width">
            {supportMetrics.map((metric) => (
              <MetricCard key={metric.label} metric={metric} />
            ))}
          </div>
        );
      case 'support-history':
        return (
          <SampleTable
            data={supportHistory}
            onAction={onAction}
            readOnly={readOnly}
          />
        );
      case 'calendar':
        return (
          <MerchantCard className="md-full-width">
            <h3>Calendar view</h3>
            <p className="md-added-widget-note">
              Sample appointments. No calendar provider is connected.
            </p>
            <div className="md-week-calendar">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((day, i) => (
                <div key={day}>
                  <strong>{day}</strong>
                  {appointments.rows.slice(i, i + 1).map((row) => (
                    <p key={row.id}>
                      {row.cells[0]}
                      <br />
                      {row.cells[1]}
                    </p>
                  ))}
                </div>
              ))}
            </div>
          </MerchantCard>
        );
      case 'segments':
        return (
          <MerchantCard className="md-full-width">
            <h3>Customer segments</h3>
            <p className="md-added-widget-note">
              Customer segment data has not been connected. No segment values
              are available.
            </p>
          </MerchantCard>
        );
    }
  }
  return (
    <>
      {layout
        .filter((section) => section.enabled && section.widgets.length)
        .map((section) => (
          <section
            className="md-section"
            data-section={section.id}
            key={section.id}
            aria-labelledby={`merchant-section-${section.id}`}
          >
            <h2 id={`merchant-section-${section.id}`}>
              {section.id === 'channels'
                ? 'Store link & channels'
                : section.id === 'activity'
                  ? data.activityTitle
                  : section.id === 'payment'
                    ? 'Payment health'
                    : section.id === 'support'
                      ? 'Support summary'
                      : section.label}
            </h2>
            <div className={`md-section-grid md-section-grid--${section.id}`}>
              {section.widgets.map((id) => (
                <div key={id} className={`md-widget md-widget--${id}`}>
                  {widget(id)}
                </div>
              ))}
            </div>
          </section>
        ))}
    </>
  );
}
