import { useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { useAuth } from '@/features/auth';
import { AdminShell } from '../components/AdminShell';
import { DashboardHeader } from '../components/dashboard/DashboardHeader';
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
  const view = params.get('view') === 'bento' ? 'bento' : 'v1';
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
  useEffect(() => {
    const previous = document.title;
    document.title = 'Master dashboard | Xelen Commerce';
    return () => {
      document.title = previous;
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
    <AdminShell view={view}>
      {({
        mobileOpen,
        onMenu,
        onUnavailable: unavailable,
        onDetails: showDetails,
      }) => (
        <>
          <DashboardHeader
            today={today}
            navigationOpen={mobileOpen}
            preset={preset}
            range={range}
            onRangeChange={changeRange}
            onMenu={onMenu}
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
            allMerchantsTo="/admin/merchants"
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
        </>
      )}
    </AdminShell>
  );
}
