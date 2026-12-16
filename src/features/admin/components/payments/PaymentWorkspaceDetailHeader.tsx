import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Menu } from 'lucide-react';
export function PaymentWorkspaceDetailHeader({
  title,
  backLabel,
  backTo,
  mobileOpen,
  onMenu,
  children,
}: {
  title: string;
  backLabel: string;
  backTo: string;
  mobileOpen: boolean;
  onMenu: () => void;
  children: ReactNode;
}) {
  return (
    <header className="ap-detail-header">
      <Link to={backTo} className="ap-back">
        <ArrowLeft size={22} />
        Back to {backLabel}
      </Link>
      <div className="ap-detail-title-row">
        <div className="ap-title-row">
          <button
            type="button"
            className="dashboard-icon-button dashboard-mobile-menu"
            aria-label="Open admin navigation"
            aria-expanded={mobileOpen}
            onClick={onMenu}
          >
            <Menu size={22} />
          </button>
          <h1>{title}</h1>
          <span className="dashboard-sample-label">Sample data</span>
        </div>
        <div className="ap-detail-actions">{children}</div>
      </div>
    </header>
  );
}
