import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { Menu } from 'lucide-react';
import { useAuth } from '@/features/auth';
import { Modal } from '@/components/common/Modal';
import { MerchantSidebar } from './MerchantSidebar';
import { MerchantButton } from './Primitives';
import type { MerchantView, SampleAction } from '../../types/dashboard';
import '../../styles/dashboard.css';
export function MerchantShell({
  children,
  view = 'retail',
  readOnly = false,
}: {
  children: (options: {
    onAction: SampleAction;
    onMenu: () => void;
  }) => ReactNode;
  view?: MerchantView;
  readOnly?: boolean;
}) {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const collapsed = params.get('sidebar') === 'collapsed';
  const [mobileOpen, setMobileOpen] = useState(false);
  const [message, setMessage] = useState<{
    title: string;
    description: string;
  } | null>(null);
  const close = useCallback(() => setMessage(null), []),
    closeMobile = useCallback(() => setMobileOpen(false), []);
  const onAction = useCallback<SampleAction>(
    (title, description) =>
      setMessage({
        title,
        description:
          description ??
          'This section has not been connected yet. You are viewing fixed Figma sample data; no business action has been performed.',
      }),
    [],
  );
  useEffect(() => {
    const media = window.matchMedia?.('(min-width: 1024px)');
    const listener = () => {
      if (media?.matches) setMobileOpen(false);
    };
    media?.addEventListener('change', listener);
    return () => media?.removeEventListener('change', listener);
  }, []);
  return (
    <div
      className="merchant-dashboard"
      data-sidebar-collapsed={collapsed}
      data-merchant-view={view}
    >
      <MerchantSidebar
        email={user!.email}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onMobileClose={closeMobile}
        onCollapse={() => {
          const next = new URLSearchParams(params);
          if (collapsed) next.delete('sidebar');
          else next.set('sidebar', 'collapsed');
          setParams(next);
        }}
        onAction={onAction}
        view={view}
        onView={(nextView) => {
          const next = new URLSearchParams(params);
          next.set('type', nextView);
          setParams(next);
        }}
        readOnly={readOnly}
      />
      <main
        id="main-content"
        tabIndex={-1}
        className="md-main"
        aria-label={
          readOnly ? 'Read-only merchant dashboard' : 'Merchant workspace'
        }
      >
        {children({ onAction, onMenu: () => setMobileOpen(true) })}
      </main>
      {message && (
        <Modal title={message.title} onClose={close}>
          <p>{message.description}</p>
          <MerchantButton className="md-dialog-done" onClick={close}>
            Close
          </MerchantButton>
        </Modal>
      )}
    </div>
  );
}
export function MerchantMenuButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      className="md-icon-button md-mobile-trigger"
      aria-label="Open merchant navigation"
      onClick={onClick}
    >
      <Menu size={22} />
    </button>
  );
}
