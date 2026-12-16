import { PaymentActionDialog } from './PaymentActionDialog';
import { Info, ListFilter } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { AdminShell } from '../AdminShell';
import { usePaymentOperations } from '../../hooks/use-payment-operations';
import type { OperationalPaymentTab } from '../../types/payment-operations';
import { PaymentsHeader } from './PaymentsHeader';
import { PaymentListPanel, PaymentEmptyState } from './PaymentListPanel';
import { PaymentFilterChips } from './PaymentFilterChips';
import { PaymentOperationsTable } from './PaymentOperationsTable';
import { PaymentFilters } from './PaymentFilters';
import { PaymentNotice } from './PaymentNotice';
import { PaymentSamplePrint } from './PaymentSamplePrint';
import { PaymentDeleteDialog } from './PaymentDeleteDialog';
import { AlertThresholdDialog } from './AlertThresholdDialog';

export function PaymentOperationsWorkspace({
  tab,
}: {
  tab: OperationalPaymentTab;
}) {
  const state = usePaymentOperations(tab);
  const title =
    tab === 'pending'
      ? 'Pending Payments'
      : tab === 'refunds'
        ? 'Refunds'
        : tab === 'failed'
          ? 'Failed payments'
          : 'Chargebacks';
  const noun =
    tab === 'pending' ? 'payments' : tab === 'failed' ? 'failed payments' : tab;
  const label = tab === 'pending' ? 'Pending payments' : title;
  return (
    <AdminShell className="admin-payments ap-operations">
      {({ mobileOpen, onMenu, onUnavailable }) => (
        <>
          <PaymentsHeader
            tab={tab}
            navigationOpen={mobileOpen}
            onMenu={onMenu}
            onUnavailable={onUnavailable}
            preset={state.preset}
            range={state.range}
            onTabChange={state.changeTab}
            onRangeChange={(range, preset) =>
              state.change({
                period: preset,
                reportFrom: preset === 'custom' ? range.start : null,
                reportTo: preset === 'custom' ? range.end : null,
              })
            }
          />
          <PaymentNotice
            message={state.notice}
            onClose={() => state.setNotice('')}
          />
          <PaymentListPanel
            title={title}
            noun={noun}
            total={state.available.length}
            filtered={state.filtered.length}
            query={state.query}
            onSearch={(value) => state.change({ q: value || null })}
            page={state.page}
            size={state.size}
            label={label}
            searchPlaceholder={
              tab === 'refunds'
                ? 'Search merchants...'
                : tab === 'failed'
                  ? 'Search payments..'
                  : `Search ${noun}...`
            }
            onPage={(page) => state.change({ page: String(page) })}
            onSize={(size) => state.change({ size: String(size) })}
            tools={
              <>
                <Button
                  ref={state.anchor}
                  className="ap-button"
                  variant="secondary"
                  aria-haspopup="dialog"
                  aria-expanded={state.filtersOpen}
                  onClick={() => state.setFiltersOpen((value) => !value)}
                >
                  <ListFilter size={20} />
                  Filters
                </Button>
                {tab === 'pending' && (
                  <Button
                    className="ap-button"
                    variant="secondary"
                    onClick={() => state.setThresholdOpen(true)}
                  >
                    <Info size={20} />
                    Alert Threshold
                  </Button>
                )}
              </>
            }
            chips={
              <PaymentFilterChips
                filters={state.filters}
                onChange={state.change}
              />
            }
          >
            {state.filtered.length ? (
              <PaymentOperationsTable
                tab={tab}
                rows={state.visible}
                sort={state.sort}
                onSort={(key) =>
                  state.change({
                    sort: key,
                    direction:
                      state.sort?.key === key && state.sort.direction === 'asc'
                        ? 'desc'
                        : 'asc',
                  })
                }
                selected={state.selected}
                onSelect={state.select}
                onSelectPage={state.selectPage}
                onAction={(action, row) =>
                  state.action(action, row, onUnavailable)
                }
              />
            ) : (
              <PaymentEmptyState noun={noun} onClear={state.clearFilters} />
            )}
            {state.filtersOpen && (
              <PaymentFilters
                key={tab}
                anchor={state.anchor}
                value={state.filters}
                tab={tab}
                onClose={state.closeFilters}
                onApply={state.applyFilters}
              />
            )}
          </PaymentListPanel>
          {state.thresholdOpen && tab === 'pending' && (
            <AlertThresholdDialog
              minutes={state.threshold}
              flaggedCount={state.flaggedCount}
              selectedCount={state.selected.size}
              onClose={state.closeThreshold}
              onApply={state.applyThreshold}
            />
          )}
          {state.deleteTarget && (
            <PaymentDeleteDialog
              record={state.deleteTarget}
              onClose={state.closeDelete}
              onConfirm={state.remove}
            />
          )}
          {state.retryTarget && (
            <PaymentActionDialog
              record={state.retryTarget.record}
              cancel={state.retryTarget.cancel}
              onClose={state.closeRetry}
              onConfirm={state.confirmRetry}
            />
          )}
          {state.printRecord && (
            <PaymentSamplePrint record={state.printRecord} />
          )}
        </>
      )}
    </AdminShell>
  );
}
