import { useNavigate, useLocation } from 'react-router';
import { referenceMerchants } from '../data/merchant-list';
import { failedPayments } from '../data/failed-payments';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  pendingPayments,
  refundPayments,
  chargebackPayments,
} from '../data/payment-operations';
import { applyPendingFlags } from '../lib/payment-operations';
import {
  downloadPaymentCsv,
  filterPayments,
  paymentFilterValues,
  emptyPaymentFilters,
} from '../lib/payments';
import type {
  OperationalPayment,
  FailedPayment,
  OperationalPaymentTab,
  OperationalPaymentAction,
  ThresholdConfiguration,
  ThresholdMinutes,
} from '../types/payment-operations';
import { usePaymentQuery } from './use-payment-query';
import { usePaymentPrint } from './use-payment-print';

export function usePaymentOperations(tab: OperationalPaymentTab) {
  const query = usePaymentQuery();
  const navigate = useNavigate();
  const location = useLocation();
  const [retryTarget, setRetryTarget] = useState<{
    record: FailedPayment;
    cancel: boolean;
  } | null>(null);
  const closeRetry = useCallback(() => setRetryTarget(null), []);
  const [retryStatuses, setRetryStatuses] = useState<
    Map<string, FailedPayment['status']>
  >(() => new Map());
  const { printRecord, setPrintRecord } = usePaymentPrint();
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [removed, setRemoved] = useState<Set<string>>(() => new Set());
  const [manual, setManual] = useState<Set<string>>(() => new Set());
  const [threshold, setThreshold] = useState<ThresholdMinutes>(30);
  const [overrides, setOverrides] = useState<Map<string, ThresholdMinutes>>(
    () => new Map(),
  );
  const [notice, setNotice] = useState('');
  const [thresholdOpen, setThresholdOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<OperationalPayment | null>(
    null,
  );
  const anchor = useRef<HTMLButtonElement>(null);
  const closeFilters = useCallback(() => setFiltersOpen(false), []);
  const closeThreshold = useCallback(() => setThresholdOpen(false), []);
  const closeDelete = useCallback(() => setDeleteTarget(null), []);
  const pending = applyPendingFlags(
    pendingPayments,
    threshold,
    overrides,
    manual,
  );
  const records: OperationalPayment[] =
    tab === 'pending'
      ? pending
      : tab === 'refunds'
        ? refundPayments
        : tab === 'failed'
          ? failedPayments.map((row) => ({
              ...row,
              status: retryStatuses.get(row.id) ?? row.status,
            }))
          : chargebackPayments;
  const available = records.filter((row) => !removed.has(row.id));
  const filtered = filterPayments(
    available,
    query.filters,
    query.query,
    query.sort,
  );
  const page = query.pageFor(filtered.length);
  const visible = filtered.slice((page - 1) * query.size, page * query.size);
  const flaggedCount = pending.filter(
    (row) => !removed.has(row.id) && row.status === 'Flagged',
  ).length;
  const select = (id: string, value: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      if (value) next.add(id);
      else next.delete(id);
      return next;
    });
  const selectPage = (value: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      for (const row of visible) {
        if (value) next.add(row.id);
        else next.delete(row.id);
      }
      return next;
    });
  function action(
    action: OperationalPaymentAction,
    row: OperationalPayment,
    onUnavailable: (title: string) => void,
  ) {
    if (action === 'merchant') {
      const merchant = referenceMerchants.find(
        (item) => item.name === row.merchant,
      );
      if (merchant) void navigate('/admin/merchants/' + merchant.id);
      else onUnavailable('Merchant profile for ' + row.merchant);
    } else if (action === 'transaction') {
      if (row.kind === 'failed')
        void navigate(
          '/admin/payments/transactions/' +
            encodeURIComponent(row.id) +
            (query.params.get('sidebar') === 'collapsed'
              ? '?sidebar=collapsed'
              : ''),
          { state: { paymentsReturnTo: location.pathname + location.search } },
        );
      else
        onUnavailable(
          'Original transaction — no linked transaction identifier supplied for this sample',
        );
    } else if (
      (action === 'retry' || action === 'cancel') &&
      row.kind === 'failed'
    )
      setRetryTarget({ record: row, cancel: action === 'cancel' });
    else if (action === 'flag') {
      setManual((current) => new Set([...current, row.id]));
      setNotice(
        'Sample payment flagged locally. No alert was sent and no financial record was changed.',
      );
    } else if (action === 'delete') setDeleteTarget(row);
    else if (action === 'csv') {
      downloadPaymentCsv([row], `zellen-sample-${row.kind}.csv`);
      setNotice(
        'Labelled sample exported as CSV. No financial records were accessed.',
      );
    } else if (action === 'pdf') {
      setPrintRecord(row);
      setNotice(
        'Use your browser’s print dialog to save this labelled sample as PDF.',
      );
    } else
      onUnavailable(
        'Chargeback actions — additional designs and integration are not supplied',
      );
  }
  function applyThreshold(value: ThresholdConfiguration) {
    if (value.all) {
      setThreshold(value.minutes);
      setOverrides(new Map());
    } else
      setOverrides((current) => {
        const next = new Map(current);
        for (const id of selected) next.set(id, value.minutes);
        return next;
      });
    closeThreshold();
    setNotice(
      'Sample alert threshold updated locally. No payment monitoring or notifications were configured.',
    );
  }
  function remove() {
    if (!deleteTarget) return;
    setRemoved((current) => new Set([...current, deleteTarget.id]));
    setSelected((current) => {
      const next = new Set(current);
      next.delete(deleteTarget.id);
      return next;
    });
    closeDelete();
    setNotice(
      'Sample row removed from this preview only. No financial record was deleted.',
    );
  }
  useEffect(() => {
    const previous = document.title;
    document.title = `${tab === 'pending' ? 'Pending Payments' : tab === 'refunds' ? 'Refunds' : tab === 'failed' ? 'Failed payments' : 'Chargebacks'} | Xelen Commerce`;
    return () => {
      document.title = previous;
    };
  }, [tab]);
  return {
    ...query,
    retryTarget,
    closeRetry,
    confirmRetry: () => {
      if (!retryTarget) return;
      setRetryStatuses(
        (current) =>
          new Map([
            ...current,
            [
              retryTarget.record.id,
              retryTarget.cancel ? 'No retry' : 'Retry scheduled',
            ],
          ]),
      );
      setNotice(
        'Sample retry status updated locally. No payment was attempted or scheduled.',
      );
      closeRetry();
    },
    available,
    filtered,
    visible,
    page,
    selected,
    select,
    selectPage,
    notice,
    setNotice,
    flaggedCount,
    threshold,
    applyThreshold,
    thresholdOpen,
    setThresholdOpen,
    closeThreshold,
    filtersOpen,
    setFiltersOpen,
    closeFilters,
    anchor,
    deleteTarget,
    closeDelete,
    remove,
    action,
    printRecord,
    applyFilters: (filters: Parameters<typeof paymentFilterValues>[0]) => {
      query.change(paymentFilterValues(filters));
      closeFilters();
    },
    clearFilters: () =>
      query.change({ ...paymentFilterValues(emptyPaymentFilters()), q: null }),
    changeTab: (next: Parameters<typeof query.selectTab>[0]) => {
      closeFilters();
      closeThreshold();
      closeDelete();
      closeRetry();
      setNotice('');
      query.selectTab(next);
    },
  };
}
