import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  ArrowRight,
  BookOpen,
  Eye,
  Gift,
  Inbox,
  Link as LinkIcon,
  PlusSquare,
} from 'lucide-react';
import {
  presetRange,
  validRange,
  type DatePreset,
  type DateRange,
} from '@/utils/date-range';
import { useAuth } from '@/features/auth';
import {
  merchantDashboardSource,
  sampleBusiness,
} from '../../data/dashboard-fixtures';
import { defaultLayout } from '../../lib/dashboard-layout';
import { MerchantShell } from './MerchantShell';
import { MerchantHeader } from './MerchantHeader';
import { MerchantButton, MerchantCard } from './Primitives';
import { BusinessSummary } from './StoreCards';
import { CustomizeDashboard } from './CustomizeDashboard';
import { DashboardSections } from './DashboardSections';
import type {
  DashboardSection,
  MerchantView,
  SampleAction,
} from '../../types/dashboard';
function DashboardContent({
  view,
  onAction,
  onMenu,
  readOnly,
}: {
  view: MerchantView;
  onAction: SampleAction;
  onMenu: () => void;
  readOnly: boolean;
}) {
  const [params, setParams] = useSearchParams();
  const [layout, setLayout] = useState(() => defaultLayout(view));
  const [customize, setCustomize] = useState(false),
    [saved, setSaved] = useState(false);
  const close = useCallback(() => setCustomize(false), []);
  const requested = params.get('period');
  const candidate = {
    start: params.get('from') ?? '',
    end: params.get('to') ?? '',
  };
  const preset: DatePreset =
    requested === 'today' || requested === 'monthly'
      ? requested
      : requested === 'custom' && validRange(candidate)
        ? 'custom'
        : 'weekly';
  const range = preset === 'custom' ? candidate : presetRange(preset);
  const compare = params.get('compare') === 'true';
  const data = merchantDashboardSource.get(view);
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
    <>
      {readOnly && (
        <MerchantCard className="md-operator-banner">
          <span>
            <Eye size={22} />
          </span>
          <div>
            <strong>Operator read view · {sampleBusiness.name}</strong>
            <p>
              Read-only sample of the merchant dashboard. No merchant account is
              being accessed; actions are disabled.
            </p>
          </div>
          <Link to="/admin">
            Back to Operator Dashboard
            <ArrowRight size={22} />
          </Link>
        </MerchantCard>
      )}
      <MerchantHeader
        onMenu={onMenu}
        onNotifications={() => onAction('Notifications')}
        onCustomize={() => {
          setSaved(false);
          setCustomize(true);
        }}
        compare={compare}
        onCompare={(value) => {
          const next = new URLSearchParams(params);
          if (value) next.set('compare', 'true');
          else next.delete('compare');
          setParams(next);
        }}
        preset={preset}
        range={range}
        onRange={changeRange}
        readOnly={readOnly}
      />
      {saved && (
        <p className="md-layout-saved" role="status">
          Dashboard layout saved for this visit.
        </p>
      )}
      {!readOnly && (
        <MerchantCard className="md-quick-actions">
          <h2>Quick actions</h2>
          <div>
            <MerchantButton
              variant="primary"
              onClick={() =>
                onAction(view === 'bookings' ? 'Add Offer' : 'Add product')
              }
            >
              <PlusSquare size={20} />
              {view === 'bookings' ? 'Add Offer' : 'Add product'}
            </MerchantButton>
            <MerchantButton onClick={() => onAction('Create share link')}>
              <LinkIcon size={20} />
              Create share link
            </MerchantButton>
            <MerchantButton
              onClick={() =>
                onAction(
                  view === 'bookings'
                    ? 'View Bookings'
                    : view === 'digital'
                      ? 'View sales'
                      : 'View orders',
                )
              }
            >
              {view === 'bookings' ? (
                <BookOpen size={20} />
              ) : (
                <Gift size={20} />
              )}
              {view === 'bookings'
                ? 'View Bookings'
                : view === 'digital'
                  ? 'View sales'
                  : 'View orders'}
            </MerchantButton>
            <MerchantButton onClick={() => onAction('Open inbox')}>
              <Inbox size={20} />
              Open inbox
            </MerchantButton>
          </div>
        </MerchantCard>
      )}
      <BusinessSummary onAction={onAction} readOnly={readOnly} />
      <DashboardSections
        layout={layout}
        data={data}
        onAction={onAction}
        readOnly={readOnly}
      />
      {customize && !readOnly && (
        <CustomizeDashboard
          view={view}
          layout={layout}
          onClose={close}
          onSave={(next: DashboardSection[]) => {
            setLayout(next);
            setSaved(true);
            close();
          }}
        />
      )}
    </>
  );
}
export function MerchantDashboard({
  readOnly = false,
}: {
  readOnly?: boolean;
}) {
  const [params] = useSearchParams();
  const { user, snapshot } = useAuth();
  const requested = params.get('type');
  const view: MerchantView =
    requested === 'bookings' || requested === 'digital' ? requested : 'retail';
  useEffect(() => {
    const previous = document.title;
    document.title = 'Merchant dashboard | Xelen Commerce';
    return () => {
      document.title = previous;
    };
  }, []);
  return (
    <MerchantShell view={view} readOnly={readOnly}>
      {({ onAction, onMenu }) => (
        <DashboardContent
          key={`${user!.id}:${snapshot.activeTenant ?? ''}:${snapshot.generation}:${view}`}
          view={view}
          onAction={onAction}
          onMenu={onMenu}
          readOnly={readOnly}
        />
      )}
    </MerchantShell>
  );
}
