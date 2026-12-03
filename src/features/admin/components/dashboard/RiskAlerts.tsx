import { useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { DashboardCard, StatusBadge } from './DashboardPrimitives';
import type { RiskAlert } from '../../types/dashboard';

export function RiskAlerts({
  alerts,
  bento = false,
  onView,
}: {
  alerts: RiskAlert[];
  bento?: boolean;
  onView: (title: string, detail: string) => void;
}) {
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(8);
  const pages = Math.max(1, Math.ceil(alerts.length / pageSize));
  const shown = alerts.slice(
    bento ? page * pageSize : 0,
    bento ? (page + 1) * pageSize : 4,
  );
  return (
    <DashboardCard
      className={`dashboard-risk${bento ? ' dashboard-risk--bento' : ''}`}
    >
      <header className="dashboard-section-heading">
        <h2>Risk alerts</h2>
        <button
          type="button"
          className="dashboard-text-button"
          onClick={() =>
            onView(
              'Risk alerts',
              `${alerts.length} illustrative alerts are included. Risk review workflows are not connected.`,
            )
          }
        >
          View all <ArrowRight size={24} strokeWidth={1.5} />
        </button>
      </header>
      <ul className="dashboard-risk-list">
        {shown.map((alert) => (
          <li key={alert.id}>
            <div>
              <div className="dashboard-risk-title">
                <h3>{alert.title}</h3>
                <StatusBadge
                  tone={
                    alert.severity === 'Critical'
                      ? 'negative'
                      : alert.severity === 'High'
                        ? 'warning'
                        : alert.severity === 'Medium'
                          ? 'info'
                          : 'neutral'
                  }
                >
                  {alert.severity}
                </StatusBadge>
              </div>
              <p>{alert.description}</p>
              <time>{alert.time}</time>
            </div>
            <button
              type="button"
              className="dashboard-icon-button"
              aria-label={`View alert ${alert.title}`}
              onClick={() =>
                onView(
                  alert.title,
                  `${alert.description}. This is a mock risk alert; no risk action has been performed.`,
                )
              }
            >
              <ArrowRight size={24} strokeWidth={1.5} />
            </button>
          </li>
        ))}
      </ul>
      {bento && (
        <footer className="dashboard-table-footer dashboard-risk-footer">
          <p>
            Total items: <strong>{alerts.length}</strong>
          </p>
          <nav aria-label="Risk alert pagination">
            <button
              type="button"
              className="dashboard-page-button"
              aria-label="Previous risk alerts"
              disabled={page === 0}
              onClick={() => setPage((value) => value - 1)}
            >
              <ChevronLeft size={18} />
            </button>
            {[...new Set([0, 1, 2, page, pages - 1])]
              .filter((value) => value >= 0 && value < pages)
              .sort((a, b) => a - b)
              .map((value, index, values) => (
                <span key={value}>
                  {index > 0 && value - (values[index - 1] ?? value) > 1 && (
                    <span className="dashboard-page-ellipsis">…</span>
                  )}
                  <button
                    type="button"
                    className="dashboard-page-button"
                    aria-label={`Risk page ${value + 1}`}
                    aria-current={page === value ? 'page' : undefined}
                    onClick={() => setPage(value)}
                  >
                    {value + 1}
                  </button>
                </span>
              ))}
            <button
              type="button"
              className="dashboard-page-button"
              aria-label="Next risk alerts"
              disabled={page >= pages - 1}
              onClick={() => setPage((value) => value + 1)}
            >
              <ChevronRight size={18} />
            </button>
          </nav>
          <label>
            Show per page{' '}
            <select
              aria-label="Risk alerts per page"
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value));
                setPage(0);
              }}
            >
              {[8, 16, 32].map((size) => (
                <option key={size}>{size}</option>
              ))}
            </select>
          </label>
        </footer>
      )}
    </DashboardCard>
  );
}
