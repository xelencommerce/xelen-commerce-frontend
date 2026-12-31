import { useLocation, useSearchParams, Link } from 'react-router';
import { Menu, Bell } from 'lucide-react';
import { RecordsTable } from '@/components/common/RecordsTable';
import { AdminInvitationPreview } from './components/access/AdminInvitationPreview';
import { AdminShell } from './components/AdminShell';
import { Notifications } from './components/Notifications';
import { AdminManagement } from './components/access/AdminManagement';
import { merchantProfileReference } from './data/merchant-profile';
import { referenceSnapshot } from './services/reference-dashboard-source';
import { StatusBadge } from '@/components/ui/StatusBadge';
import '@/components/common/workspace.css';

function Queue({ support, onMenu }: { support: boolean; onMenu: () => void }) {
  const [params, setParams] = useSearchParams();
  const title = support ? 'Open support tickets' : 'Risk alerts';
  const columns = support
    ? ['Ticket ID', 'Merchant', 'Subject', 'Status', 'Assigned agent', 'Opened']
    : ['Alert', 'Description', 'Severity', 'Time'];
  const rows = support
    ? merchantProfileReference.tickets
        .filter((t) => !t.resolved)
        .map((t) => [
          t.id,
          merchantProfileReference.name,
          t.subject,
          t.status,
          t.agent,
          t.opened,
        ])
    : referenceSnapshot('bento').alerts.map((a) => [
        a.title,
        a.description,
        a.severity,
        a.time,
      ]);
  const current = rows.find((r) => r[0] === params.get('alert'));
  return (
    <div className="ws-page">
      <header className="ws-heading">
        <button
          className="ws-mobile"
          onClick={onMenu}
          aria-label="Open navigation"
        >
          <Menu />
        </button>
        <div>
          <h1>{title}</h1>
        </div>
        <Link
          className="ws-btn"
          to="/admin/notifications"
          aria-label="Notifications"
        >
          <Bell />
        </Link>
      </header>
      {current && (
        <section className="ws-card ws-form">
          <h2>{current[0]}</h2>
          <dl className="ws-pairs">
            {columns.slice(1).map((c, i) => (
              <div key={c}>
                <dt>{c}</dt>
                <dd>{current[i + 1]}</dd>
              </div>
            ))}
          </dl>
          <div className="ws-actions">
            <button className="ws-link" onClick={() => setParams({})}>
              Back to list
            </button>
            <Link
              className="ws-btn"
              to={
                support
                  ? '/admin/merchants/REF-MERCHANT-0001?tab=chat'
                  : '/admin/payments?tab=risk'
              }
            >
              {support ? 'Open merchant chat' : 'Risk Monitoring'}
            </Link>
          </div>
        </section>
      )}
      <RecordsTable
        title={support ? 'Support tickets' : 'All alerts'}
        columns={columns}
        rows={rows}
        filter={support ? 'Status' : 'Severity'}
        renderCell={(r, c) =>
          c === 'Severity' ? (
            <StatusBadge
              tone={
                r[2] === 'Critical'
                  ? 'negative'
                  : r[2] === 'High'
                    ? 'warning'
                    : 'neutral'
              }
            >
              {r[2]}
            </StatusBadge>
          ) : undefined
        }
        actions={(r) => (
          <button
            className="ws-link"
            onClick={() => {
              setParams({ alert: r[0]! });
              document.documentElement.scrollTo?.({ top: 0 });
            }}
          >
            View
          </button>
        )}
      />
    </div>
  );
}
export function WorkspacePage() {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  if (
    import.meta.env.DEV &&
    pathname === '/admin/admin-management' &&
    params.get('preview') === 'invitation'
  )
    return <AdminInvitationPreview />;
  return (
    <AdminShell>
      {({ onMenu }) =>
        pathname === '/admin/notifications' ? (
          <Notifications onMenu={onMenu} />
        ) : pathname === '/admin/admin-management' ? (
          <AdminManagement onMenu={onMenu} />
        ) : (
          <Queue
            key={pathname}
            support={pathname === '/admin/support'}
            onMenu={onMenu}
          />
        )
      }
    </AdminShell>
  );
}
