import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router';
import { riskFlags } from '../data/payment-risk';
import { referenceMerchants } from '../data/merchant-list';
import { filterRiskFlags } from '../lib/payment-risk';
import { emptyPaymentFilters, paymentFilterValues } from '../lib/payments';
import type { RiskFlag } from '../types/payment-risk';
import { usePaymentQuery } from './use-payment-query';
import { usePaymentPrint } from './use-payment-print';
export type RiskAction = 'details' | 'merchant' | 'dismiss' | 'delete';
export function usePaymentRisk() {
  const query = usePaymentQuery();
  const navigate = useNavigate();
  const printing = usePaymentPrint<RiskFlag>();
  const [dismissed, setDismissed] = useState<Map<string, string>>(
    () => new Map(),
  );
  const [removed, setRemoved] = useState<Set<string>>(() => new Set());
  const [target, setTarget] = useState<{
    record: RiskFlag;
    action: 'dismiss' | 'delete';
  } | null>(null);
  const closeTarget = useCallback(() => setTarget(null), []);
  const [notice, setNotice] = useState('');
  const rows = riskFlags
    .filter((row) => !removed.has(row.id))
    .map((row) =>
      dismissed.has(row.id) ? { ...row, status: 'Dismissed' as const } : row,
    );
  const filtered = filterRiskFlags(
    rows,
    query.filters,
    query.query,
    query.sort,
  );
  const page = query.pageFor(filtered.length);
  const record = rows.find((row) => row.id === query.params.get('flag'));
  function action(
    action: RiskAction,
    row: RiskFlag,
    onUnavailable: (title: string) => void,
  ) {
    if (action === 'details') query.change({ flag: row.id });
    else if (action === 'dismiss' || action === 'delete')
      setTarget({ record: row, action });
    else {
      const merchant = referenceMerchants.find(
        (item) => item.name === row.merchant,
      );
      if (merchant) void navigate('/admin/merchants/' + merchant.id);
      else onUnavailable('Merchant profile for ' + row.merchant);
    }
  }
  return {
    ...query,
    ...printing,
    notice,
    setNotice,
    rows,
    filtered,
    page,
    record,
    target,
    closeTarget,
    action,
    dismissal: record ? dismissed.get(record.id) : undefined,
    summary: {
      active: rows.filter((row) => row.status !== 'Dismissed').length,
      critical: rows.filter(
        (row) => row.status !== 'Dismissed' && row.severity === 'Critical',
      ).length,
      review: rows.filter((row) => row.status === 'Under review').length,
    },
    confirm: (reason: string) => {
      if (!target) return;
      if (target.action === 'dismiss') {
        setDismissed(
          (current) => new Map([...current, [target.record.id, reason]]),
        );
        setNotice(
          'Sample flag dismissed locally. No compliance record or notification was changed.',
        );
      } else {
        setRemoved((current) => new Set([...current, target.record.id]));
        setNotice(
          'Sample flag removed from this preview only. No risk record was deleted.',
        );
        if (record?.id === target.record.id) query.change({ flag: null });
      }
      closeTarget();
    },
    clear: () =>
      query.change({ ...paymentFilterValues(emptyPaymentFilters()), q: null }),
  };
}
