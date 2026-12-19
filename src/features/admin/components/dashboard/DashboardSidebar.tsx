import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router';
import {
  ChevronDown,
  PanelLeft,
  CreditCard,
  LayoutDashboard,
  LogIn,
  Package,
  Settings,
  Store,
  Wallet,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const navigation: { label: string; icon: LucideIcon }[] = [
  { label: 'Dashboard', icon: LayoutDashboard },
  { label: 'Merchant Management', icon: Store },
  { label: 'Payments & Finances', icon: Wallet },
  { label: 'Products & Store', icon: Package },
  { label: 'Subscription Management', icon: CreditCard },
];

export function DashboardSidebar({
  collapsed,
  mobileOpen,
  onCollapse,
  onClose,
  onUnavailable,
  profileName,
  profileActions,
  homeTo = '/__preview/super-admin/master-dashboard',
  merchantsTo,
  paymentsTo,
  productsTo,
  subscriptionsTo,
  onProfile,
}: {
  collapsed: boolean;
  mobileOpen: boolean;
  onCollapse: () => void;
  onClose: () => void;
  onUnavailable: (title: string) => void;
  profileName?: string;
  profileActions?: ReactNode;
  homeTo?: string;
  merchantsTo?: string;
  paymentsTo?: string;
  productsTo?: string;
  subscriptionsTo?: string;
  onProfile?: () => void;
}) {
  const aside = useRef<HTMLElement>(null);
  const profile = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function outside(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !profile.current?.contains(event.target) &&
        profile.current
      )
        profile.current.open = false;
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape' && profile.current?.open) {
        profile.current.open = false;
        profile.current.querySelector('summary')?.focus();
      }
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, []);
  useEffect(() => {
    if (!mobileOpen) return;
    const previous =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    aside.current
      ?.querySelector<HTMLElement>('.dashboard-drawer-close')
      ?.focus();
    function keydown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab') return;
      const nodes = [
        ...(aside.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled), a, summary',
        ) ?? []),
      ].filter((el) => el.getClientRects().length > 0);
      if (event.shiftKey && document.activeElement === nodes[0]) {
        event.preventDefault();
        nodes.at(-1)?.focus();
      }
      if (!event.shiftKey && document.activeElement === nodes.at(-1)) {
        event.preventDefault();
        nodes[0]?.focus();
      }
    }
    document.addEventListener('keydown', keydown);
    return () => {
      document.removeEventListener('keydown', keydown);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [mobileOpen, onClose]);
  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close admin navigation backdrop"
          className="dashboard-drawer-backdrop"
          onClick={onClose}
        />
      )}
      <aside
        ref={aside}
        id="super-admin-navigation"
        className="dashboard-sidebar"
        data-collapsed={collapsed}
        data-mobile-open={mobileOpen}
        role={mobileOpen ? 'dialog' : undefined}
        aria-modal={mobileOpen ? true : undefined}
        aria-label="Super Admin navigation"
      >
        <div className="dashboard-sidebar-top">
          <Link
            to={homeTo}
            className="dashboard-brand"
            aria-label="Zellen Master dashboard"
          >
            <span>Z</span>
            <strong>Zellen</strong>
          </Link>
          <button
            type="button"
            className="dashboard-icon-button dashboard-collapse"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={onCollapse}
          >
            <PanelLeft size={20} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            aria-label="Close admin navigation"
            className="dashboard-icon-button dashboard-drawer-close"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
        <nav aria-label="Super Admin sections">
          {navigation.map(({ label, icon: Icon }) =>
            label === 'Dashboard' ||
            (label === 'Merchant Management' && merchantsTo) ||
            (label === 'Payments & Finances' && paymentsTo) ||
            (label === 'Products & Store' && productsTo) ||
            (label === 'Subscription Management' && subscriptionsTo) ? (
              <NavLink
                key={label}
                to={
                  label === 'Dashboard'
                    ? homeTo
                    : label === 'Merchant Management'
                      ? merchantsTo!
                      : label === 'Subscription Management'
                        ? subscriptionsTo!
                        : label === 'Products & Store'
                          ? productsTo!
                          : paymentsTo!
                }
                end={label === 'Dashboard'}
                className="dashboard-nav-item"
                title={collapsed ? label : undefined}
                aria-label={label}
                onClick={onClose}
              >
                <Icon size={24} strokeWidth={1.5} />
                <span>{label}</span>
              </NavLink>
            ) : (
              <button
                key={label}
                type="button"
                className="dashboard-nav-item"
                title={collapsed ? label : undefined}
                aria-label={label}
                onClick={() => {
                  onUnavailable(label);
                }}
              >
                <Icon size={24} strokeWidth={1.5} />
                <span>{label}</span>
              </button>
            ),
          )}
        </nav>
        <div className="dashboard-sidebar-bottom">
          <button
            type="button"
            className="dashboard-nav-item"
            aria-label="Settings"
            title={collapsed ? 'Settings' : undefined}
            onClick={() => onUnavailable('Settings')}
          >
            <Settings size={20} strokeWidth={1.5} />
            <span>Settings</span>
          </button>
          <details ref={profile} className="dashboard-profile">
            <summary
              aria-label={
                profileName
                  ? 'Open administrator profile'
                  : 'Open demo administrator profile'
              }
            >
              <span className="dashboard-profile-avatar">
                {(profileName ?? 'Olaf').slice(0, 1).toUpperCase()}
              </span>
              <span className="dashboard-profile-text">
                <strong title={profileName}>{profileName ?? 'Olaf'}</strong>
                <small>
                  {profileName ? 'Super Admin' : 'Demo administrator'}
                </small>
              </span>
              <ChevronDown size={16} />
            </summary>
            <div className="dashboard-profile-menu">
              <p>{profileName ? 'Signed-in account' : 'Development profile'}</p>
              <button
                type="button"
                onClick={() => {
                  if (profile.current) profile.current.open = false;
                  if (onProfile) onProfile();
                  else onUnavailable('Profile settings');
                }}
              >
                Profile & settings
              </button>
              {profileActions ?? (
                <Link to="/login">
                  <LogIn size={16} /> Return to login
                </Link>
              )}
            </div>
          </details>
        </div>
      </aside>
    </>
  );
}
