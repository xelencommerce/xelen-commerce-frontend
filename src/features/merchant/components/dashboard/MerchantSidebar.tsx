import { Link, NavLink } from 'react-router';
import {
  ChartNoAxesCombined,
  ChartPie,
  ChevronsUpDown,
  CircleHelp,
  LayoutGrid,
  MessageCircle,
  Package,
  PanelLeft,
  Settings,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { SessionControls } from '@/features/auth';
import type { MerchantView, SampleAction } from '../../types/dashboard';
const navigation = [
  { label: 'Customer Management', icon: Users },
  { label: 'Products & Store', icon: ShoppingBag },
  { label: 'Segmentations', icon: ChartPie },
  { label: 'Messaging Hub', icon: MessageCircle, badge: '31' },
  { label: 'Operations Team', icon: Package },
  { label: 'Sales Team', icon: ChartNoAxesCombined },
];
export function MerchantSidebar({
  email,
  collapsed,
  mobileOpen,
  onMobileClose,
  onCollapse,
  onAction,
  view,
  onView,
  readOnly = false,
}: {
  email: string;
  collapsed: boolean;
  mobileOpen: boolean;
  onMobileClose: () => void;
  onCollapse: () => void;
  onAction: SampleAction;
  view: MerchantView;
  onView: (view: MerchantView) => void;
  readOnly?: boolean;
}) {
  const content = (
    <>
      <div className="md-sidebar-top">
        <Link
          to={readOnly ? '/admin/merchant-dashboard' : '/merchant'}
          className="md-brand"
        >
          <span>Z</span>
          <strong>Zellen</strong>
        </Link>
        <button
          type="button"
          className="md-icon-button md-collapse"
          aria-label={
            collapsed ? 'Expand merchant sidebar' : 'Collapse merchant sidebar'
          }
          onClick={onCollapse}
        >
          <PanelLeft size={20} />
        </button>
        <button
          type="button"
          className="md-icon-button md-close-navigation"
          aria-label="Close merchant navigation"
          onClick={onMobileClose}
        >
          <X size={20} />
        </button>
      </div>
      <nav aria-label="Merchant navigation">
        <NavLink
          to={readOnly ? '/admin/merchant-dashboard' : '/merchant'}
          end
          className="md-nav-item"
          onClick={onMobileClose}
          title={collapsed ? 'Dashboard' : undefined}
        >
          <LayoutGrid size={22} />
          <span>Dashboard</span>
        </NavLink>
        {navigation.map(({ label, icon: Icon, badge }) =>
          label === 'Customer Management' ? (
            <NavLink
              key={label}
              to={
                readOnly
                  ? '/admin/merchant-dashboard/customers'
                  : '/merchant/customers'
              }
              className="md-nav-item"
              onClick={onMobileClose}
              title={collapsed ? label : undefined}
            >
              <Icon size={22} />
              <span>{label}</span>
            </NavLink>
          ) : (
            <button
              key={label}
              type="button"
              className="md-nav-item"
              disabled={readOnly}
              onClick={() => {
                onMobileClose();
                onAction(label);
              }}
              title={collapsed ? label : undefined}
              aria-label={label}
            >
              <Icon size={22} />
              <span>{label}</span>
              {badge && <span className="md-nav-count">{badge}</span>}
            </button>
          ),
        )}
      </nav>
      <div className="md-sidebar-bottom">
        <button
          type="button"
          className="md-nav-item"
          disabled={readOnly}
          onClick={() => onAction('Help & Support')}
          aria-label="Help & Support"
        >
          <CircleHelp size={22} />
          <span>Help & Support</span>
        </button>
        {!readOnly ? (
          <Link
            to="/merchant/account"
            className="md-nav-item"
            onClick={onMobileClose}
            title={collapsed ? 'Settings' : undefined}
          >
            <Settings size={22} />
            <span>Settings</span>
          </Link>
        ) : (
          <button
            type="button"
            className="md-nav-item"
            disabled
            aria-label="Settings"
          >
            <Settings size={22} />
            <span>Settings</span>
          </button>
        )}
        <details className="md-profile">
          <summary aria-label="Your merchant account" title={email}>
            <span className="md-avatar">{email.slice(0, 1).toUpperCase()}</span>
            <span className="md-profile-text">
              <strong>{email}</strong>
              <small>{readOnly ? 'Super Admin · Read only' : 'Merchant'}</small>
            </span>
            <ChevronsUpDown size={20} />
          </summary>
          <div className="md-profile-menu">
            <p>{email}</p>
            {!readOnly && (
              <>
                <Link to="/merchant/account">Account & business profile</Link>
                <label>
                  Dashboard sample
                  <select
                    value={view}
                    onChange={(event) =>
                      onView(event.target.value as MerchantView)
                    }
                  >
                    <option value="retail">Retail</option>
                    <option value="bookings">Bookings</option>
                    <option value="digital">Digital products</option>
                  </select>
                </label>
              </>
            )}
            <SessionControls />
          </div>
        </details>
      </div>
    </>
  );
  return (
    <>
      <aside className="md-sidebar" data-collapsed={collapsed}>
        {content}
      </aside>
      {mobileOpen && (
        <Modal
          title="Merchant navigation"
          onClose={onMobileClose}
          className="md-navigation-modal"
        >
          <div className="md-sidebar-mobile">{content}</div>
        </Modal>
      )}
    </>
  );
}
