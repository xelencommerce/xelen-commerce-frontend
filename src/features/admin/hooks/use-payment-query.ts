import { useSearchParams } from 'react-router';
import { PAYMENTS_REFERENCE_TODAY } from '../data/payments';
import { presetRange, validRange } from '../lib/dashboard-dates';
import { readPaymentFilters } from '../lib/payments';
import type { DatePreset } from '../types/dashboard';
import type { PaymentSort } from '../types/payments';
import type { PaymentSection } from '../types/payment-operations';

const sortKeys: readonly PaymentSort['key'][] = [
  'amount',
  'fees',
  'status',
  'timestamp',
  'merchant',
  'customer',
  'reason',
  'initiatedBy',
  'pendingMinutes',
  'resolutionMinutes',
];
export function usePaymentQuery() {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const filters = readPaymentFilters(params);
  const key = params.get('sort');
  const sort: PaymentSort | null = sortKeys.includes(key as PaymentSort['key'])
    ? {
        key: key as PaymentSort['key'],
        direction: params.get('direction') === 'desc' ? 'desc' : 'asc',
      }
    : null;
  const size = [10, 25, 50].includes(Number(params.get('size')))
    ? Number(params.get('size'))
    : 10;
  const pageFor = (total: number) =>
    Math.min(
      Math.max(1, Math.floor(Number(params.get('page')) || 1)),
      Math.max(1, Math.ceil(total / size)),
    );
  const candidate = {
    start: params.get('reportFrom') ?? '',
    end: params.get('reportTo') ?? '',
  };
  const period = params.get('period');
  const preset: DatePreset =
    period === 'weekly' || period === 'monthly'
      ? period
      : period === 'custom' && validRange(candidate)
        ? 'custom'
        : 'today';
  const range =
    preset === 'custom'
      ? candidate
      : presetRange(preset, PAYMENTS_REFERENCE_TODAY);
  function change(values: Record<string, string | null>) {
    const next = new URLSearchParams(params);
    for (const [name, value] of Object.entries(values)) {
      if (value === null) next.delete(name);
      else next.set(name, value);
    }
    if (!('page' in values)) next.delete('page');
    setParams(next);
  }
  function selectTab(tab: PaymentSection) {
    setParams(
      new URLSearchParams({
        ...(tab === 'ledger' ? {} : { tab }),
        ...(params.get('sidebar') === 'collapsed'
          ? { sidebar: 'collapsed' }
          : {}),
      }),
    );
  }
  return {
    params,
    query,
    filters,
    sort,
    size,
    pageFor,
    preset,
    range,
    change,
    selectTab,
  };
}
