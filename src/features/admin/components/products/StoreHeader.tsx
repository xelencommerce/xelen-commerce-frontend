import { useCallback, useRef, useState, type ReactNode } from 'react';
import {
  Bell,
  Menu,
  Store,
  Search,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';
import {
  Link,
  useNavigate,
  useOutletContext,
  useSearchParams,
} from 'react-router';
import { AnchoredPopover } from '@/components/common/AnchoredPopover';
import type { AdminShellActions } from '../AdminShell';
import { storeMerchants } from '../../data/products-store';
import { storeLogos } from '../../data/store-assets';
import { useStore } from '../../lib/store-context';
import { storeSection } from '../../lib/products-store';
function MerchantPicker() {
  const { merchant } = useStore();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button
        type="button"
        ref={anchor}
        className="ps-merchant-button"
        aria-label="Select store merchant"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          setSearch('');
          setOpen((value) => !value);
        }}
      >
        <Store size={22} />
        {merchant.name}
      </button>
      {open && (
        <AnchoredPopover
          anchor={anchor}
          title="Store merchants"
          onClose={close}
          menu
          width={475}
          className="ap-popover ps-merchant-menu"
        >
          <label className="ps-merchant-search">
            <Search size={22} />
            <input
              type="search"
              aria-label="Search merchants"
              placeholder="Search..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <div className="ps-merchant-results">
            {storeMerchants
              .filter((item) =>
                item.name.toLowerCase().includes(search.toLowerCase()),
              )
              .map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={item.id === merchant.id}
                  onClick={() => {
                    close();
                    const next = new URLSearchParams({
                      tab: storeSection(params.get('tab')),
                      store: item.id,
                    });
                    if (params.get('sidebar') === 'collapsed')
                      next.set('sidebar', 'collapsed');
                    void navigate('/admin/products-store?' + next.toString());
                  }}
                >
                  {item.logo ? (
                    <img src={storeLogos[item.logo]} alt="" />
                  ) : (
                    <span className="ps-merchant-icon">
                      <Store size={25} />
                    </span>
                  )}
                  <span>
                    <strong>{item.name}</strong>
                    <small>
                      {item.products.toLocaleString('en-US')} total products
                    </small>
                  </span>
                  {item.id === merchant.id && <CheckCircle2 size={20} />}
                </button>
              ))}
            {!storeMerchants.some((item) =>
              item.name.toLowerCase().includes(search.toLowerCase()),
            ) && <p>No sample merchants found.</p>}
          </div>
        </AnchoredPopover>
      )}
    </>
  );
}
export function StoreHeader({
  title = 'Products & Store',
  subtitle = false,
  backTo,
  backLabel,
  children,
  merchant = true,
  notifications = true,
  description,
  actions,
  compact = false,
}: {
  title?: string;
  subtitle?: boolean;
  backTo?: string;
  backLabel?: string;
  children?: ReactNode;
  merchant?: boolean;
  notifications?: boolean;
  description?: string;
  actions?: AdminShellActions;
  compact?: boolean;
}) {
  const context = useOutletContext<AdminShellActions>();
  const { mobileOpen, onMenu, onUnavailable } = actions ?? context;
  return (
    <header
      className={
        'ps-header' +
        (backTo ? ' ps-detail-header' : '') +
        (compact ? ' ps-compact-header' : '')
      }
    >
      {backTo && (
        <Link className="ap-back" to={backTo}>
          <ArrowLeft size={22} />
          Back to {backLabel}
        </Link>
      )}
      <div className="ps-heading-row">
        <div className="ps-heading">
          <button
            type="button"
            className="dashboard-icon-button dashboard-mobile-menu"
            aria-label="Open admin navigation"
            aria-expanded={mobileOpen}
            aria-controls="super-admin-navigation"
            onClick={onMenu}
          >
            <Menu size={22} />
          </button>
          <div>
            <div className="ps-title">
              <h1>{title}</h1>
              <span className="dashboard-sample-label">Sample data</span>
            </div>
            {(subtitle || description) && (
              <p>
                {description ??
                  'Manage catalogue, inventory, orders and returns for each merchant.'}
              </p>
            )}
          </div>
        </div>
        <div className="ps-header-actions">
          {merchant && <MerchantPicker />}
          {children}
          {notifications && (
            <button
              type="button"
              aria-label="Notifications"
              className="dashboard-icon-button dashboard-notifications"
              onClick={() => onUnavailable('Notifications')}
            >
              <Bell size={22} />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
