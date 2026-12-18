import {
  Flag,
  ShieldAlert,
  CheckCircle2,
  Clock3,
  TrendingUp,
} from 'lucide-react';
import {
  monthlyFinancialLegend,
  monthlyFinancialStats,
  monthlyRiskStats,
  monthlySettlementStats,
} from '../../data/extended-payment-reports';
import { DetailCard } from './PaymentDetailPrimitives';
import { ReportTable } from './ReportTable';
const icons = {
  flag: Flag,
  shield: ShieldAlert,
  check: CheckCircle2,
  clock: Clock3,
  trend: TrendingUp,
};
function MiniStats({
  items,
}: {
  items: {
    title: string;
    value: string;
    tag: string;
    tone: 'positive' | 'negative';
  }[];
}) {
  return (
    <div className="ap-report-mini-stats">
      {items.map((item) => (
        <div key={item.title}>
          <p>{item.title}</p>
          <strong>{item.value}</strong>
          <span className="ap-kpi-tag" data-tone={item.tone}>
            {item.tag}
          </span>
        </div>
      ))}
    </div>
  );
}
export function MonthlyReportContent({
  print = false,
  sections,
}: {
  print?: boolean;
  sections?: string[] | undefined;
}) {
  const show = (section: string) => !sections || sections.includes(section);
  return (
    <>
      {(show('financial') || show('risk')) && (
        <div className="ap-monthly-overview">
          {show('financial') && (
            <DetailCard title="Financial summary">
              <div className="ap-monthly-financial">
                <svg
                  viewBox="0 0 210 210"
                  role="img"
                  aria-label="Illustrative financial distribution, 94.6% net payable"
                >
                  <circle
                    cx="105"
                    cy="105"
                    r="64"
                    fill="#f8f8f8"
                    stroke="#e4e7ef"
                    strokeDasharray="3 4"
                  />
                  {[
                    { color: '#35b46f', length: 376, start: 0 },
                    { color: '#345bc0', length: 18, start: 402 },
                    { color: '#e8ad38', length: 12, start: 435 },
                    { color: '#df343c', length: 1, start: 470 },
                  ].map((arc) => (
                    <circle
                      key={arc.color}
                      cx="105"
                      cy="105"
                      r="86"
                      fill="none"
                      stroke={arc.color}
                      strokeWidth="23"
                      strokeLinecap="round"
                      strokeDasharray={`${arc.length} ${540 - arc.length}`}
                      strokeDashoffset={-arc.start}
                      transform="rotate(-80 105 105)"
                    />
                  ))}
                  <text
                    x="105"
                    y="106"
                    textAnchor="middle"
                    className="ap-donut-value"
                  >
                    94.6%
                  </text>
                  <text
                    x="105"
                    y="130"
                    textAnchor="middle"
                    className="ap-donut-caption"
                  >
                    Net payable
                  </text>
                </svg>
                <dl>
                  {monthlyFinancialLegend.map((item) => (
                    <div key={item.label}>
                      <dt>
                        <span style={{ background: item.color }} />
                        {item.label}
                      </dt>
                      <dd>{item.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <MiniStats items={monthlyFinancialStats} />
            </DetailCard>
          )}
          {show('risk') && (
            <div className="ap-monthly-risk">
              {monthlyRiskStats.map((item) => {
                const Icon = icons[item.icon as keyof typeof icons];
                return (
                  <section className="dashboard-card" key={item.title}>
                    <span className="ap-report-icon">
                      <Icon size={22} />
                    </span>
                    <p>{item.title}</p>
                    <strong>{item.value}</strong>
                    <small>{item.description}</small>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      )}
      {show('settlements') && (
        <DetailCard
          title="Settlement totals"
          className="ap-monthly-settlements"
        >
          <MiniStats items={monthlySettlementStats} />
        </DetailCard>
      )}
      {show('profitability') && (
        <ReportTable table="monthly-ranking" print={print} />
      )}
    </>
  );
}
