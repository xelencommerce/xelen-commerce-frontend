import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useAuth, SessionControls } from '@/features/auth';
import { DashboardSidebar } from '../components/dashboard/DashboardSidebar';
import { DashboardHeader } from '../components/dashboard/DashboardHeader';
import { DashboardDialog } from '../components/dashboard/DashboardDialog';
import { MerchantActivityTable } from '../components/dashboard/MerchantActivityTable';
import { MasterDashboardContent } from '../components/dashboard/MasterDashboardContent';
import { presetRange, validRange } from '../lib/dashboard-dates';
import {
  referenceDashboardSource,
  referenceSnapshot,
} from '../services/reference-dashboard-source';
import type { DatePreset, DateRange } from '../types/dashboard';
import '../styles/dashboard.css';

export function AdminPage() {
  const { user, snapshot } = useAuth();
  const [params, setParams] = useSearchParams();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dialog, setDialog] = useState<{ title: string; text: string } | null>(
    null,
  );
  const view = params.get('view') === 'bento' ? 'bento' : 'v1';
  const collapsed = params.get('sidebar') === 'collapsed';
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
  const closeMobile = useCallback(() => setMobileOpen(false), []);
  const closeDialog = useCallback(() => setDialog(null), []);
  const showDetails = useCallback(
    (title: string, text: string) => setDialog({ title, text }),
    [],
  );
  const unavailable = useCallback((title: string) => {
    setMobileOpen(false);
    setDialog({
      title,
      text: 'This section is not connected yet. The dashboard figures are fixed sample data; no business action has been performed.',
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
  useEffect(() => {
    if (params.has('data')) {
      const next = new URLSearchParams(params);
      next.delete('data');
      setParams(next, { replace: true });
    }
  }, [params, setParams]);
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
  return (
    <div
      className="admin-dashboard dashboard-reference"
      data-view={view}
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
          showDetails(
            'Your account',
            `${user!.email} · Super Admin · Authenticator verified`,
          )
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
          view={view}
          sample
          onViewChange={(nextView) => {
            const next = new URLSearchParams(params);
            next.set('view', nextView);
            setParams(next);
          }}
        />
        <MasterDashboardContent
          snapshot={referenceSnapshot(view)}
          bento={view === 'bento'}
          onAction={unavailable}
          onView={showDetails}
        />
        <MerchantActivityTable
          protectedData
          source={referenceDashboardSource}
          queryScope={[
            'admin',
            user!.id,
            snapshot.generation,
            'reference-activity',
          ]}
          onUnavailable={unavailable}
          onView={(merchant) =>
            showDetails(
              merchant.name,
              `${merchant.plan} plan · ${merchant.status}. This is a fixed Figma sample, not a real merchant account action.`,
            )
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
