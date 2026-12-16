import { TrendingUp, TrendingDown } from 'lucide-react';
import type { PaymentKpi } from '../../types/payment-reports';
export function PaymentKpis({ items }: { items: PaymentKpi[] }) {
  return (
    <div className="ap-kpis">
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
                {item.direction === 'up' ? (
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
