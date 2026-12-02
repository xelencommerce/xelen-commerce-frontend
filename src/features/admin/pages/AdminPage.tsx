import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useAuth, SessionControls } from '@/features/auth';
import { ErrorState } from '@/components/feedback/ErrorState';
import { DashboardSidebar } from '../components/dashboard/DashboardSidebar';
import { DashboardHeader } from '../components/dashboard/DashboardHeader';
import { DashboardDialog } from '../components/dashboard/DashboardDialog';
import {
  DashboardCard,
  DashboardSkeleton,
} from '../components/dashboard/DashboardPrimitives';
import { QuickActions } from '../components/dashboard/QuickActions';
import { KpiCards } from '../components/dashboard/KpiCards';
import { MerchantActivityTable } from '../components/dashboard/MerchantActivityTable';
import { presetRange, validRange } from '../lib/dashboard-dates';
import { dashboardApi } from '../services/dashboard-api';
import type { DashboardReport } from '../types/api';
import type {
  DashboardDataSource,
  DashboardMetric,
  DatePreset,
  DateRange,
} from '../types/dashboard';
import '../styles/dashboard.css';

export function AdminPage() {
  const { user, snapshot } = useAuth();
  const [params, setParams] = useSearchParams();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dialog, setDialog] = useState<{ title: string; text: string } | null>(
    null,
  );
  const today = new Date().toISOString().slice(0, 10);
  const requested = params.get('period');
  const candidate = {
    start: params.get('from') ?? '',
    end: params.get('to') ?? '',
  };
  const preset: DatePreset =
    requested === 'weekly' || requested === 'monthly'
      ? requested
      : requested === 'custom' && validRange(candidate)
        ? 'custom'
        : 'today';
  const range = preset === 'custom' ? candidate : presetRange(preset, today);
  const report = useMemo<DashboardReport>(
    () =>
      preset === 'custom'
        ? { period: preset, start: range.start, end: range.end }
        : { period: preset },
    [preset, range.start, range.end],
  );
  const scope = [
    'admin',
    user!.id,
    snapshot.generation,
    'dashboard',
    report,
  ] as const;
  const overview = useQuery({
    queryKey: [...scope, 'overview'],
    queryFn: ({ signal }) => dashboardApi.overview(report, signal),
    meta: { protected: true },
  });
  const source = useMemo<Pick<DashboardDataSource, 'getActivity'>>(
    () => ({
      getActivity: async (query, signal) => {
        const result = await dashboardApi.activity(report, query, signal);
        return {
          ...result.pagination,
          items: result.items.map((item) => ({
            ...item,
            name: item.name ?? 'Unnamed merchant',
          })),
        };
      },
    }),
    [report],
  );
  const closeMobile = useCallback(() => setMobileOpen(false), []);
  const closeDialog = useCallback(() => setDialog(null), []);
  const unavailable = useCallback((title: string) => {
    setMobileOpen(false);
    setDialog({
      title,
      text: 'This section is not connected yet. No business action has been performed.',
    });
  }, []);
  useEffect(() => {
    const previous = document.title;
    document.title = 'Master dashboard | Xelen Commerce';
    const media = window.matchMedia?.('(min-width: 1024px)');
    const close = () => {
      if (media?.matches) setMobileOpen(false);
    };
    media?.addEventListener('change', close);
    return () => {
      document.title = previous;
      media?.removeEventListener('change', close);
    };
  }, []);
  function changeRange(next: DateRange, period: DatePreset) {
    const value = new URLSearchParams(params);
    value.set('period', period);
    if (period === 'custom') {
      value.set('from', next.start);
      value.set('to', next.end);
    } else {
      value.delete('from');
      value.delete('to');
    }
    setParams(value);
  }
  const collapsed = params.get('sidebar') === 'collapsed';
  const metrics = overview.data?.metrics;
  const definitions: [
    string,
    string,
    { availability: string; value: number | null },
    string,
  ][] = metrics
    ? [
        [
          'merchants',
          'Active merchants',
          metrics.activeMerchants,
          'Current active merchants as of the selected end date.',
        ],
        [
          'gmv',
          'Platform GMV',
          metrics.platformGmv,
          'Payment source not connected.',
        ],
        [
          'transactions',
          'Total transactions',
          metrics.totalTransactions,
          'Payment source not connected.',
        ],
        [
          'failed',
          'Failed payment rate',
          metrics.failedPaymentRate,
          'Payment source not connected.',
        ],
        [
          'support',
          'Open support tickets',
          metrics.openSupportTickets,
          'Support source not connected.',
        ],
        [
          'kyc',
          'Pending KYC',
          metrics.pendingKyc,
          'KYC review source not connected.',
        ],
      ]
    : [];
  const cards: DashboardMetric[] = definitions.map(
    ([id, label, value, description]) => {
      return {
        id,
        label,
        description,
        value:
          value.availability === 'available' && value.value !== null
            ? value.value.toLocaleString('en-US')
            : '—',
        tone: 'neutral',
      };
    },
  );
  return (
    <div
      className="admin-dashboard"
      data-view={collapsed ? 'collapsed' : 'v1'}
      data-sidebar-collapsed={collapsed}
    >
      <DashboardSidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onClose={closeMobile}
        onCollapse={() => {
          const next = new URLSearchParams(params);
          if (collapsed) next.delete('sidebar');
          else next.set('sidebar', 'collapsed');
          setParams(next);
        }}
        onUnavailable={unavailable}
        homeTo="/admin"
        profileName={user!.email}
        profileActions={<SessionControls />}
        onProfile={() =>
          setDialog({
            title: 'Your account',
            text: `${user!.email} · Super Admin · Authenticator verified`,
          })
        }
      />
      <main
        id="main-content"
        tabIndex={-1}
        aria-label="Super Admin workspace"
        className="dashboard-main"
      >
        <DashboardHeader
          today={today}
          navigationOpen={mobileOpen}
          preset={preset}
          range={range}
          onRangeChange={changeRange}
          onMenu={() => setMobileOpen(true)}
          onNotifications={() => unavailable('Notifications')}
          greeting={`Platform overview · ${user!.email}`}
        />
        {overview.data?.environment !== 'production' && overview.data && (
          <p className="dashboard-environment" role="note">
            {overview.data.environment === 'staging'
              ? 'Staging environment'
              : 'Development environment'}{' '}
            — may include clearly labelled demo merchants. Financial sources are
            not connected.
          </p>
        )}
        {overview.isPending ? (
          <DashboardSkeleton />
        ) : overview.isError ? (
          <DashboardCard className="dashboard-feedback">
            <ErrorState
              title="Dashboard could not load"
              description="Try again to retrieve your platform data."
              onRetry={() => {
                void overview.refetch();
              }}
            />
          </DashboardCard>
        ) : (
          <>
            {overview.isFetching && <p role="status">Updating dashboard…</p>}
            <QuickActions live onAction={unavailable} />
            <KpiCards metrics={cards} />
            <div className="dashboard-middle">
              <UnavailableCard
                title="Risk alerts"
                text="Risk monitoring is not connected yet."
              />
              <DashboardCard className="dashboard-unavailable">
                <h2>Payment health</h2>
                <p>
                  Payment statistics are unavailable until a payment source is
                  connected.
                </p>
                <div className="dashboard-unavailable-metrics">
                  <div>
                    <span>Refund volume</span>
                    <strong>—</strong>
                  </div>
                  <div>
                    <span>Chargeback rate</span>
                    <strong>—</strong>
                  </div>
                </div>
                <h3>Settlement status breakdown</h3>
                <p>Settlement records are not connected yet.</p>
              </DashboardCard>
            </div>
          </>
        )}
        <MerchantActivityTable
          key={JSON.stringify(report)}
          source={source}
          queryScope={[...scope, 'activity']}
          live
          onUnavailable={unavailable}
          onView={(item) =>
            setDialog({
              title: item.name,
              text: `${item.isDemo ? 'Labelled staging demo record. ' : ''}${item.status === 'REGISTERED' ? 'Merchant registered' : item.status === 'DEMO_SEEDED' ? 'Demo merchant seeded' : 'Business profile updated'} on ${item.date.slice(0, 10)} (UTC). Subscription information is not available.`,
            })
          }
        />
      </main>
      {dialog && (
        <DashboardDialog title={dialog.title} onClose={closeDialog}>
          <p>{dialog.text}</p>
          <button
            type="button"
            className="dashboard-button dashboard-button--primary"
            onClick={closeDialog}
          >
            Close
          </button>
        </DashboardDialog>
      )}
    </div>
  );
}
function UnavailableCard({ title, text }: { title: string; text: string }) {
  return (
    <DashboardCard className="dashboard-unavailable">
      <h2>{title}</h2>
      <div className="dashboard-unavailable-symbol" aria-hidden="true">
        —
      </div>
      <h3>Not connected</h3>
      <p>{text}</p>
    </DashboardCard>
  );
}
