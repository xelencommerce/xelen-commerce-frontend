import { Link } from 'react-router';
import {
  ArrowLeft,
  Bell,
  FileSpreadsheet,
  FileText,
  Menu,
  Undo2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { PaymentRecord } from '../../types/payments';
export function PaymentDetailHeader({
  id,
  transaction,
  record,
  returnTo,
  mobileOpen,
  onMenu,
  onUnavailable,
  onRefund,
  onCsv,
  onPdf,
  backLabel,
}: {
  id: string;
  transaction: boolean;
  record: PaymentRecord | undefined;
  returnTo: string;
  mobileOpen: boolean;
  onMenu: () => void;
  onUnavailable: (title: string) => void;
  onRefund: () => void;
  onCsv: () => void;
  onPdf: () => void;
  backLabel?: string;
}) {
  return (
    <header className="ap-detail-header">
      <Link to={returnTo} className="ap-back">
        <ArrowLeft size={22} aria-hidden />
        Back to {backLabel ?? (transaction ? 'ledger' : 'settlements')}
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
          <h1>
            {transaction ? 'Transaction' : 'Settlement'} {id}
          </h1>
          <span className="dashboard-sample-label">Sample data</span>
        </div>
        <div className="ap-detail-actions">
          {record?.id === 'STL-88453' && (
            <Button
              className="ap-button"
              variant="secondary"
              onClick={onRefund}
            >
              <Undo2 size={20} />
              Request Refund
            </Button>
          )}
          {record?.kind === 'settlements' && (
            <>
              <Button className="ap-button" variant="secondary" onClick={onCsv}>
                <FileSpreadsheet size={20} />
                Export CSV
              </Button>
              <Button className="ap-button" variant="secondary" onClick={onPdf}>
                <FileText size={20} />
                Export PDF
              </Button>
            </>
          )}
          <button
            type="button"
            className="dashboard-icon-button dashboard-notifications"
            aria-label="Notifications"
            onClick={() => onUnavailable('Notifications')}
          >
            <Bell size={22} />
          </button>
        </div>
      </div>
    </header>
  );
}
