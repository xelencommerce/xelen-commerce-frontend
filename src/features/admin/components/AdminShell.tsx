import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { SessionControls, useAuth } from '@/features/auth';
import { DashboardSidebar } from './dashboard/DashboardSidebar';
import { DashboardDialog } from './dashboard/DashboardDialog';
import '../styles/dashboard.css';

export type AdminShellActions = {
  mobileOpen: boolean;
  onMenu: () => void;
  onUnavailable: (title: string) => void;
  onDetails: (title: string, text: string) => void;
};
export function AdminShell({
  children,
  view = 'v1',
  className = '',
}: {
  children: (actions: AdminShellActions) => ReactNode;
  view?: 'v1' | 'bento';
  className?: string;
}) {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dialog, setDialog] = useState<{ title: string; text: string } | null>(
    null,
  );
  const closeMobile = useCallback(() => setMobileOpen(false), []);
  const closeDialog = useCallback(() => setDialog(null), []);
  const onDetails = useCallback(
    (title: string, text: string) => setDialog({ title, text }),
    [],
  );
  const onUnavailable = useCallback(
    (title: string) => {
      setMobileOpen(false);
      if (title === 'Notifications') {
        void navigate('/admin/notifications');
        return;
      }
      setDialog({
        title,
        text: 'This action is currently unavailable.',
      });
    },
    [navigate],
  );
  const collapsed = params.get('sidebar') === 'collapsed';
  useEffect(() => {
    const media = window.matchMedia?.('(min-width: 1024px)');
    const close = () => {
      if (media?.matches) setMobileOpen(false);
    };
    media?.addEventListener('change', close);
    return () => media?.removeEventListener('change', close);
  }, []);
  return (
    <div
      className={`admin-dashboard dashboard-reference ${className}`}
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
          setParams(next, { state: location.state as unknown });
        }}
        onUnavailable={onUnavailable}
        homeTo="/admin"
        merchantsTo="/admin/merchants"
        paymentsTo="/admin/payments"
        productsTo="/admin/products-store"
        subscriptionsTo="/admin/subscriptions"
        profileName={user!.fullName || user!.email}
        profilePhoto={user!.avatarUrl}
        profileActions={<SessionControls />}
        onProfile={() =>
          onDetails('Your account', `${user!.email} · Super Admin`)
        }
      />
      <main
        id="main-content"
        tabIndex={-1}
        aria-label="Super Admin workspace"
        className="dashboard-main"
      >
        {children({
          mobileOpen,
          onMenu: () => setMobileOpen(true),
          onUnavailable,
          onDetails,
        })}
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
