import { useId } from 'react';
import { Flag, TrendingDown, TrendingUp } from 'lucide-react';
import { ProfileBadge, ProfileCard } from './ProfilePrimitives';
import { profileFinanceReference as reference } from '../../../data/merchant-profile';

export function RiskGauge() {
  return (
    <svg
      viewBox="0 0 132 86"
      role="img"
      aria-label={`Sample risk score ${reference.risk.value}, ${reference.risk.level}`}
      className="amp-risk-gauge"
    >
      <path
        d="M 8 69 A 58 58 0 0 1 124 69"
        fill="none"
        stroke="#e4e4e4"
        strokeWidth="13"
      />
      <path
        d="M 8 69 A 58 58 0 0 1 124 69"
        fill="none"
        stroke="#36b571"
        strokeWidth="13"
        pathLength="100"
        strokeDasharray={`${reference.risk.arc} 100`}
      />
      <text x="66" y="59" textAnchor="middle" className="amp-gauge-value">
        {reference.risk.value}
      </text>
      <text x="66" y="77" textAnchor="middle" className="amp-gauge-label">
        {reference.risk.level}
      </text>
    </svg>
  );
}
function Bars({ values, label }: { values: number[]; label: string }) {
  const title = useId();
  const baseline = Math.max(...values);
  return (
    <svg
      viewBox={`0 0 322 ${baseline + 20}`}
      style={{ height: baseline + 20 }}
      role="img"
      aria-labelledby={title}
      className="amp-bars"
    >
      <title id={title}>
        {label}; June through November. Fixed sample values.
      </title>
      {values.map((value, i) => (
        <g key={i}>
          <rect
            x={i * 55}
            y={baseline - value}
            width="47"
            height={value}
            rx="4"
            fill={i === 5 ? '#36b571' : '#e4e4e4'}
          />
          <text x={i * 55 + 23.5} y={baseline + 17} textAnchor="middle">
            {reference.months[i]}
          </text>
        </g>
      ))}
    </svg>
  );
}
function Stats({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="amp-stat-grid">
      {items.map((item) => (
        <div key={item.label}>
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
export function ProfileFinance({
  flagged,
  onFlag,
}: {
  flagged: string | null;
  onFlag: () => void;
}) {
  return (
    <div className="amp-finance-row">
      <ProfileCard title="Refund Rate" className="amp-refunds">
        <div className="amp-refund-value">
          <strong>{reference.refund.value}</strong>
          <span>
            <TrendingDown size={22} aria-hidden />
          </span>
        </div>
        <p className="amp-muted">{reference.refund.trend}</p>
        <Stats items={reference.refund.stats} />
        <p className="amp-muted">Refund rate trend, last 6 months</p>
        <Bars label="Refund rate trend" values={reference.refund.bars} />
      </ProfileCard>
      <ProfileCard
        title="Risk Score"
        className="amp-risk"
        action={
          <button type="button" className="amp-text-button" onClick={onFlag}>
            <Flag size={20} aria-hidden />
            Flag risk
          </button>
        }
      >
        <div className="amp-risk-summary">
          <RiskGauge />
          <dl>
            {reference.risk.details.map((item) => (
              <div key={item.label}>
                <dt>{item.label}</dt>
                <dd>{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        {flagged && (
          <ProfileBadge tone="amber">Sample flag: {flagged}</ProfileBadge>
        )}
        <p className="amp-muted">Risk score, last 6 months</p>
        <Bars label="Risk score trend" values={reference.risk.bars} />
      </ProfileCard>
      <ProfileCard
        title="Chargeback Rate"
        className="amp-chargebacks"
        action={
          <ProfileBadge tone="green">{reference.chargeback.level}</ProfileBadge>
        }
      >
        <svg
          className="amp-chargeback-chart"
          viewBox="0 0 220 220"
          role="img"
          aria-label={`Sample chargeback rate ${reference.chargeback.value} of transactions`}
        >
          <circle
            cx="110"
            cy="110"
            r="88"
            fill="none"
            stroke="#e4e4e4"
            strokeWidth="17"
          />
          <circle
            cx="110"
            cy="110"
            r="88"
            fill="none"
            stroke="#36b571"
            strokeWidth="17"
            pathLength="100"
            strokeDasharray={`${reference.chargeback.arc} 100`}
            transform="rotate(-90 110 110)"
          />
          <text x="110" y="108" textAnchor="middle" className="amp-gauge-value">
            {reference.chargeback.value}
          </text>
          <text x="110" y="134" textAnchor="middle" className="amp-donut-label">
            of transactions
          </text>
        </svg>
        <div className="amp-chargeback-trend">
          <span>
            <TrendingUp size={20} aria-hidden />
          </span>
          <p>{reference.chargeback.trend}</p>
        </div>
        <Stats items={reference.chargeback.stats} />
      </ProfileCard>
    </div>
  );
}
