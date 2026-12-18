import type { CSSProperties } from 'react';
import { TrendingUp, TrendingDown, ArrowUp, ArrowDown } from 'lucide-react';
import type { PaymentKpi } from '../../types/payment-reports';
export function PaymentKpis({
  items,
  directionStyle = 'diagonal',
}: {
  items: PaymentKpi[];
  directionStyle?: 'vertical' | 'diagonal';
}) {
  return (
    <div
      className="ap-kpis"
      style={{ '--ap-kpi-columns': Math.min(items.length, 4) } as CSSProperties}
    >
      {items.map((item) => (
        <section key={item.title} className="dashboard-card ap-kpi">
          <p>{item.title}</p>
          {item.tag && (
            <span className="ap-kpi-tag" data-tone={item.tone}>
              {item.tag}
            </span>
          )}
          <div>
            <strong>{item.value}</strong>
            {item.direction && (
              <span className="ap-kpi-trend" data-tone={item.tone}>
                {directionStyle === 'vertical' ? (
                  item.direction === 'up' ? (
                    <ArrowUp size={19} />
                  ) : (
                    <ArrowDown size={19} />
                  )
                ) : item.direction === 'up' ? (
                  <TrendingUp size={19} />
                ) : (
                  <TrendingDown size={19} />
                )}
              </span>
            )}
          </div>
          <small>{item.description}</small>
        </section>
      ))}
    </div>
  );
}
