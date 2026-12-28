import type { ReactNode, ComponentProps } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Metric, Tone } from '../../types/dashboard';
export function MerchantCard({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return <Card className={`md-card ${className}`}>{children}</Card>;
}
export function MerchantButton({
  children,
  className = '',
  variant = 'secondary',
  ...props
}: ComponentProps<typeof Button>) {
  return (
    <Button variant={variant} className={`md-button ${className}`} {...props}>
      {children}
    </Button>
  );
}
export function Badge({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?: Tone;
}) {
  return (
    <StatusBadge className="md-badge" tone={tone} data-tone={tone}>
      {children}
    </StatusBadge>
  );
}
export function Trend({
  direction = 'up',
  tone = 'positive',
}: {
  direction?: 'up' | 'down';
  tone?: Tone;
}) {
  return (
    <span
      className="md-trend"
      data-tone={tone}
      aria-label={direction === 'up' ? 'Increase' : 'Decrease'}
    >
      {direction === 'up' ? (
        <TrendingUp size={20} />
      ) : (
        <TrendingDown size={20} />
      )}
    </span>
  );
}
export function MetricCard({
  metric,
  className = '',
}: {
  metric: Metric;
  className?: string;
}) {
  return (
    <MerchantCard className={`md-metric ${className}`}>
      <div className="md-metric-label">
        <h3>{metric.label}</h3>
        {metric.change && (
          <Badge tone={metric.tone ?? 'positive'}>{metric.change}</Badge>
        )}
      </div>
      <div className="md-metric-value">
        <strong>{metric.value}</strong>
        {metric.trend && (
          <Trend direction={metric.trend} tone={metric.tone ?? 'positive'} />
        )}
      </div>
      {metric.description && <p>{metric.description}</p>}
    </MerchantCard>
  );
}
export function Toggle({
  label,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      disabled={disabled}
      className="md-toggle"
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  );
}
