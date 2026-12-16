import { useCallback, useEffect, useRef, useState } from 'react';
import { CircleX, FileText, ListFilter } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { AdminShell } from '../AdminShell';
import { usePaymentRisk } from '../../hooks/use-payment-risk';
import { paymentFilterValues } from '../../lib/payments';
import { PaymentKpis } from './PaymentKpis';
import { PaymentsHeader } from './PaymentsHeader';
import { PaymentNotice } from './PaymentNotice';
import { PaymentListPanel, PaymentEmptyState } from './PaymentListPanel';
import { PaymentFilterChips } from './PaymentFilterChips';
import { PaymentFilters } from './PaymentFilters';
import { PaymentRiskTable } from './PaymentRiskTable';
import { PaymentRiskDetails } from './PaymentRiskDetails';
import { PaymentWorkspaceDetailHeader } from './PaymentWorkspaceDetailHeader';
import { DismissFlagDialog } from './DismissFlagDialog';
import { PaymentDeleteDialog } from './PaymentDeleteDialog';
export function PaymentRiskWorkspace() {
  const state = usePaymentRisk();
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const detail = state.params.has('flag');
  const back = new URLSearchParams(state.params);
  back.delete('flag');
  useEffect(() => {
    const previous = document.title;
    document.title =
      (detail ? 'Risk flag' : 'Risk Monitoring') + ' | Xelen Commerce';
    return () => {
      document.title = previous;
    };
  }, [detail]);
  return (
    <AdminShell className="admin-payments ap-risk-workspace">
      {({ mobileOpen, onMenu, onUnavailable }) => (
        <>
          {detail ? (
            <PaymentWorkspaceDetailHeader
              title={`Flag ${state.params.get('flag')}`}
              backLabel="risk monitoring"
              backTo={'/admin/payments?' + back.toString()}
              mobileOpen={mobileOpen}
              onMenu={onMenu}
            >
              {state.record && (
                <>
                  <Button
                    variant="secondary"
                    className="ap-button"
                    disabled={state.record.status === 'Dismissed'}
                    onClick={() =>
                      state.action('dismiss', state.record!, onUnavailable)
                    }
                  >
                    <CircleX size={20} />
                    Dismiss flag
                  </Button>
                  <Button
                    variant="secondary"
                    className="ap-button"
                    onClick={() => state.setPrintRecord(state.record!)}
                  >
                    <FileText size={20} />
                    Export PDF
                  </Button>
                </>
              )}
            </PaymentWorkspaceDetailHeader>
          ) : (
            <PaymentsHeader
              tab="risk"
              navigationOpen={mobileOpen}
              onMenu={onMenu}
              onUnavailable={onUnavailable}
              preset={state.preset}
              range={state.range}
              onTabChange={state.selectTab}
              onRangeChange={(range, preset) =>
                state.change({
                  period: preset,
                  reportFrom: preset === 'custom' ? range.start : null,
                  reportTo: preset === 'custom' ? range.end : null,
                })
              }
            />
          )}
          <PaymentNotice
            message={state.notice}
            onClose={() => state.setNotice('')}
          />
          {detail ? (
            state.record ? (
              <PaymentRiskDetails
                record={state.record}
                dismissal={state.dismissal}
                onUnavailable={onUnavailable}
              />
            ) : (
              <section className="dashboard-card ap-empty">
                <h2>Flag not found</h2>
                <p>
                  This identifier is not part of the supplied sample records.
                </p>
                <Button
                  className="ap-button"
                  onClick={() => state.change({ flag: null })}
                >
                  Return to risk monitoring
                </Button>
              </section>
            )
          ) : (
            <>
              <PaymentKpis
                items={[
                  {
                    title: 'Total active flags',
                    value: String(state.summary.active),
                    description: 'Up 2 vs last period',
                    tag: '+2',
                    direction: 'up',
                    tone: 'negative',
                  },
                  {
                    title: 'Critical severity',
                    value: String(state.summary.critical),
                    description: 'Across 4 merchants',
                    tag: 'Needs action',
                    tone: 'negative',
                  },
                  {
                    title: 'Under review',
                    value: String(state.summary.review),
                    description: 'Assigned to compliance',
                  },
                ]}
              />
              <PaymentListPanel
                title="Risk flags"
                noun={
                  state.rows.some((row) => row.status === 'Dismissed')
                    ? 'flags'
                    : 'active flags'
                }
                label="Risk flags"
                total={state.rows.length}
                filtered={state.filtered.length}
                query={state.query}
                searchPlaceholder="Search merchants..."
                onSearch={(q) => state.change({ q: q || null })}
                page={state.page}
                size={state.size}
                onPage={(page) => state.change({ page: String(page) })}
                onSize={(size) => state.change({ size: String(size) })}
                tools={
                  <Button
                    ref={anchor}
                    className="ap-button"
                    variant="secondary"
                    aria-haspopup="dialog"
                    aria-expanded={open}
                    onClick={() => setOpen((value) => !value)}
                  >
                    <ListFilter size={20} />
                    Filters
                  </Button>
                }
                chips={
                  <PaymentFilterChips
                    filters={state.filters}
                    onChange={state.change}
                  />
                }
              >
                {state.filtered.length ? (
                  <PaymentRiskTable
                    rows={state.filtered.slice(
                      (state.page - 1) * state.size,
                      state.page * state.size,
                    )}
                    onAction={(action, row) =>
                      state.action(action, row, onUnavailable)
                    }
                  />
                ) : (
                  <PaymentEmptyState noun="risk flags" onClear={state.clear} />
                )}
                {open && (
                  <PaymentFilters
                    anchor={anchor}
                    tab="risk"
                    value={state.filters}
                    onClose={close}
                    onApply={(filters) => {
                      state.change(paymentFilterValues(filters));
                      close();
                    }}
                  />
                )}
              </PaymentListPanel>
            </>
          )}
          {state.target &&
            (state.target.action === 'dismiss' ? (
              <DismissFlagDialog
                record={state.target.record}
                onClose={state.closeTarget}
                onConfirm={state.confirm}
              />
            ) : (
              <PaymentDeleteDialog
                record={state.target.record}
                onClose={state.closeTarget}
                onConfirm={() => state.confirm('')}
              />
            ))}
          {state.printRecord && (
            <section className="ap-print-only">
              <h1>Sample risk flag {state.printRecord.id}</h1>
              <p>Figma sample only. No compliance or financial record.</p>
              <dl>
                {Object.entries(state.printRecord).map(([key, value]) => (
                  <div key={key}>
                    <dt>{key}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </>
      )}
    </AdminShell>
  );
}
