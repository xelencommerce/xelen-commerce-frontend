import { TrendingUp } from 'lucide-react';
import { DashboardCard, StatusBadge } from './DashboardPrimitives';
import { GmvLineChart } from './DashboardCharts';
import { KpiCards } from './KpiCards';
import { PaymentHealth } from './PaymentHealth';
import { QuickActions } from './QuickActions';
import { RiskAlerts } from './RiskAlerts';
import type { DashboardSnapshot } from '../../types/dashboard';

export function MasterDashboardContent({
  snapshot,
  bento,
  gmv = {
    title: 'Platform GMV',
    value: '$1.24M',
    previous: '$1.12M',
    change: '+5.1%',
  },
  onAction,
  onView,
}: {
  snapshot: DashboardSnapshot;
  bento: boolean;
  gmv?: { title: string; value: string; previous: string; change: string };
  onAction: (title: string) => void;
  onView: (title: string, text: string) => void;
}) {
  return bento ? (
    <>
      <div className="dashboard-bento-top">
        <DashboardCard className="dashboard-gmv-card">
          <h2>{gmv.title}</h2>
          <div className="dashboard-gmv-value">
            <strong>{gmv.value}</strong>
            <span className="dashboard-trend">
              <TrendingUp size={20} strokeWidth={1.5} />
            </span>
          </div>
          <p className="dashboard-gmv-comparison">
            vs {gmv.previous} last period{' '}
            <StatusBadge tone="positive">{gmv.change}</StatusBadge>
          </p>
          <GmvLineChart points={snapshot.gmvTrend} reference />
        </DashboardCard>
        <KpiCards metrics={snapshot.metrics} bento />
      </div>
      <div className="dashboard-bento-middle">
        <QuickActions bento onAction={onAction} />
        <PaymentHealth snapshot={snapshot} bento periodLabel="today" />
      </div>
      <RiskAlerts alerts={snapshot.alerts} bento onView={onView} />
    </>
  ) : (
    <>
      <QuickActions onAction={onAction} />
      <KpiCards metrics={snapshot.metrics} />
      <div className="dashboard-middle">
        <RiskAlerts alerts={snapshot.alerts} onView={onView} />
        <PaymentHealth snapshot={snapshot} periodLabel="today" />
      </div>
    </>
  );
}
