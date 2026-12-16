import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router';
import { ListFilter } from 'lucide-react';
import { useAuth } from '@/features/auth';
import { Button } from '@/components/ui/Button';
import { AdminShell } from '../components/AdminShell';
import { PaymentDetails } from '../components/payments/PaymentDetails';
import { PaymentFilters } from '../components/payments/PaymentFilters';
import {
  PaymentsTable,
  type PaymentAction,
} from '../components/payments/PaymentsTable';
import { RefundDialog } from '../components/payments/RefundDialog';
import { PaymentDetailHeader } from '../components/payments/PaymentDetailHeader';
import { PaymentsHeader } from '../components/payments/PaymentsHeader';
import {
  PaymentListPanel,
  PaymentEmptyState,
} from '../components/payments/PaymentListPanel';
import { PaymentFilterChips } from '../components/payments/PaymentFilterChips';
import { PaymentNotice } from '../components/payments/PaymentNotice';
import { PaymentDeleteDialog } from '../components/payments/PaymentDeleteDialog';
import { PaymentSamplePrint } from '../components/payments/PaymentSamplePrint';
import { PaymentRiskWorkspace } from '../components/payments/PaymentRiskWorkspace';
import { PaymentReportingWorkspace } from '../components/payments/PaymentReportingWorkspace';
import { PaymentOperationsWorkspace } from '../components/payments/PaymentOperationsWorkspace';
import { usePaymentQuery } from '../hooks/use-payment-query';
import { usePaymentPrint } from '../hooks/use-payment-print';
import { failedPayments } from '../data/failed-payments';
import { paymentReference } from '../data/payments';
import {
  downloadPaymentCsv,
  filterPayments,
  paymentFilterValues,
  emptyPaymentFilters,
} from '../lib/payments';
import type { PaymentRecord, PaymentTab } from '../types/payments';
import '../styles/payments.css';

function LedgerSettlementWorkspace() {
  const state = usePaymentQuery();
  const location = useLocation();
  const navigate = useNavigate();
  const { transactionId, settlementId } = useParams();
  const tab: PaymentTab =
    settlementId || state.params.get('tab') === 'settlements'
      ? 'settlements'
      : 'ledger';
  const id = transactionId ?? settlementId;
  const records = paymentReference[transactionId ? 'ledger' : tab];
  const failedRecord = transactionId
    ? failedPayments.find((item) => item.id === transactionId)
    : undefined;
  const record: PaymentRecord | undefined = id
    ? (records.find((item) => item.id === id) ??
      (failedRecord
        ? { ...failedRecord, kind: 'ledger', status: 'Failed' }
        : undefined))
    : undefined;
  const [removed, setRemoved] = useState<Set<string>>(() => new Set());
  const [deleteTarget, setDeleteTarget] = useState<PaymentRecord | null>(null);
  const { printRecord, setPrintRecord } = usePaymentPrint();
  const [refund, setRefund] = useState(false);
  const [notice, setNotice] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  const closeFilters = useCallback(() => setFiltersOpen(false), []);
  const closeDelete = useCallback(() => setDeleteTarget(null), []);
  const closeRefund = useCallback(() => setRefund(false), []);
  const available = records.filter((item) => !removed.has(item.id));
  const filtered = filterPayments(
    available,
    state.filters,
    state.query,
    state.sort,
  );
  const page = state.pageFor(filtered.length);
  const sidebar =
    state.params.get('sidebar') === 'collapsed' ? '&sidebar=collapsed' : '';
  const fallbackBack =
    '/admin/payments?tab=' +
    (failedRecord ? 'failed' : transactionId ? 'ledger' : tab) +
    sidebar;
  const backState = location.state as { paymentsReturnTo?: unknown } | null;
  const returnTo =
    typeof backState?.paymentsReturnTo === 'string' &&
    /^\/admin\/payments(?:\?|$)/.test(backState.paymentsReturnTo)
      ? backState.paymentsReturnTo
      : fallbackBack;
  useEffect(() => {
    const previous = document.title;
    document.title =
      (id
        ? (transactionId ? 'Transaction ' : 'Settlement ') + id
        : 'Payments & Finances') + ' | Xelen Commerce';
    return () => {
      document.title = previous;
    };
  }, [id, transactionId]);
  function action(
    action: PaymentAction,
    row: PaymentRecord,
    onUnavailable: (title: string) => void,
  ) {
    if (action === 'details')
      void navigate(
        '/admin/payments/' +
          (row.kind === 'ledger' ? 'transactions' : 'settlements') +
          '/' +
          encodeURIComponent(row.id) +
          (sidebar ? '?sidebar=collapsed' : ''),
        { state: { paymentsReturnTo: location.pathname + location.search } },
      );
    else if (action === 'delete') setDeleteTarget(row);
    else if (action === 'csv') {
      downloadPaymentCsv([row]);
      setNotice(
        'Sample settlement exported as CSV. No financial records were accessed.',
      );
    } else if (action === 'pdf') {
      setPrintRecord(row);
      setNotice(
        'Use your browser’s print dialog to save this labelled sample as PDF.',
      );
    } else onUnavailable('Receipt file not supplied in the design');
  }
  const noun = tab === 'ledger' ? 'transactions' : 'settlements';
  return (
    <AdminShell className={'admin-payments ' + (id ? 'ap-details-page' : '')}>
      {({ mobileOpen, onMenu, onUnavailable }) => (
        <>
          {id ? (
            <PaymentDetailHeader
              id={id}
              backLabel={
                failedRecord
                  ? 'failed payments'
                  : transactionId
                    ? 'ledger'
                    : 'settlements'
              }
              transaction={Boolean(transactionId)}
              record={record}
              returnTo={returnTo}
              mobileOpen={mobileOpen}
              onMenu={onMenu}
              onUnavailable={onUnavailable}
              onRefund={() => setRefund(true)}
              onCsv={() => {
                if (record) action('csv', record, onUnavailable);
              }}
              onPdf={() => {
                if (record) action('pdf', record, onUnavailable);
              }}
            />
          ) : (
            <PaymentsHeader
              tab={tab}
              navigationOpen={mobileOpen}
              onMenu={onMenu}
              onUnavailable={onUnavailable}
              preset={state.preset}
              range={state.range}
              onTabChange={(tab) => {
                closeFilters();
                setNotice('');
                state.selectTab(tab);
              }}
              onRangeChange={(range, preset) =>
                state.change({
                  period: preset,
                  reportFrom: preset === 'custom' ? range.start : null,
                  reportTo: preset === 'custom' ? range.end : null,
                })
              }
            />
          )}
          <PaymentNotice message={notice} onClose={() => setNotice('')} />
          {id ? (
            record ? (
              <PaymentDetails
                key={record.id}
                record={record}
                onUnavailable={onUnavailable}
              />
            ) : (
              <section className="dashboard-card ap-empty">
                <h2>
                  {transactionId ? 'Transaction' : 'Settlement'} not found
                </h2>
                <p>
                  This identifier is not part of the supplied sample records.
                </p>
                <Link to={returnTo}>
                  Return to {transactionId ? 'ledger' : 'settlements'}
                </Link>
              </section>
            )
          ) : (
            <PaymentListPanel
              title={
                'All ' + (tab === 'ledger' ? 'Transactions' : 'Settlements')
              }
              noun={noun}
              label={tab === 'ledger' ? 'Transactions' : 'Settlements'}
              total={available.length}
              filtered={filtered.length}
              query={state.query}
              onSearch={(value) => state.change({ q: value || null })}
              page={page}
              size={state.size}
              onPage={(page) => state.change({ page: String(page) })}
              onSize={(size) => state.change({ size: String(size) })}
              tools={
                <Button
                  ref={anchor}
                  className="ap-button"
                  variant="secondary"
                  aria-haspopup="dialog"
                  aria-expanded={filtersOpen}
                  onClick={() => setFiltersOpen((value) => !value)}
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
              {filtered.length ? (
                <PaymentsTable
                  rows={filtered.slice(
                    (page - 1) * state.size,
                    page * state.size,
                  )}
                  tab={tab}
                  sort={state.sort}
                  onSort={(key) =>
                    state.change({
                      sort: key,
                      direction:
                        state.sort?.key === key &&
                        state.sort.direction === 'asc'
                          ? 'desc'
                          : 'asc',
                    })
                  }
                  onAction={(actionName, row) =>
                    action(actionName, row, onUnavailable)
                  }
                />
              ) : (
                <PaymentEmptyState
                  noun={noun}
                  onClear={() =>
                    state.change({
                      ...paymentFilterValues(emptyPaymentFilters()),
                      q: null,
                    })
                  }
                />
              )}
              {filtersOpen && (
                <PaymentFilters
                  key={tab}
                  anchor={anchor}
                  value={state.filters}
                  tab={tab}
                  onClose={closeFilters}
                  onApply={(filters) => {
                    state.change(paymentFilterValues(filters));
                    closeFilters();
                  }}
                />
              )}
            </PaymentListPanel>
          )}
          {deleteTarget && (
            <PaymentDeleteDialog
              record={deleteTarget}
              onClose={closeDelete}
              onConfirm={() => {
                setRemoved((current) => new Set([...current, deleteTarget.id]));
                setNotice(
                  'Sample row removed from this preview only. No financial record was deleted.',
                );
                closeDelete();
              }}
            />
          )}
          {refund && (
            <RefundDialog
              onClose={closeRefund}
              onPreview={() => {
                closeRefund();
                setNotice(
                  'Refund request preview complete. Nothing was submitted or refunded.',
                );
              }}
            />
          )}
          {printRecord && <PaymentSamplePrint record={printRecord} />}
        </>
      )}
    </AdminShell>
  );
}
export function PaymentsPage() {
  const { user, snapshot } = useAuth();
  const [params] = useSearchParams();
  const { transactionId, settlementId } = useParams();
  const tab = params.get('tab');
  const key = user!.id + ':' + snapshot.generation;
  if (!transactionId && !settlementId && tab === 'risk')
    return <PaymentRiskWorkspace key={key} />;
  if (!transactionId && !settlementId && tab === 'reporting')
    return <PaymentReportingWorkspace key={key} />;
  return !transactionId &&
    !settlementId &&
    (tab === 'pending' ||
      tab === 'refunds' ||
      tab === 'chargebacks' ||
      tab === 'failed') ? (
    <PaymentOperationsWorkspace key={key} tab={tab} />
  ) : (
    <LedgerSettlementWorkspace key={key} />
  );
}
