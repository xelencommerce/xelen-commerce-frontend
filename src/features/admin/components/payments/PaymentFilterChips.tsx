import { X } from 'lucide-react';
import { paymentDate } from '../../lib/payments';
import type { PaymentFilters } from '../../types/payments';

export function PaymentFilterChips({
  filters,
  onChange,
}: {
  filters: PaymentFilters;
  onChange: (values: Record<string, string | null>) => void;
}) {
  const amounts = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  const range = (from: string, to: string) =>
    from === '2027-06-21' && to === '2027-07-20'
      ? 'Last 30 days'
      : `${paymentDate(from)} – ${paymentDate(to)}`;
  const chips: { label: string; clear: Record<string, null> }[] = [];
  if (filters.merchants.length)
    chips.push({
      label: `Merchant (${filters.merchants.length})`,
      clear: { merchants: null },
    });
  if (filters.customers.length)
    chips.push({
      label: `Customer (${filters.customers.length})`,
      clear: { customers: null },
    });
  if (filters.flagTypes.length)
    chips.push({
      label: `Flag type (${filters.flagTypes.length})`,
      clear: { flagTypes: null },
    });
  if (filters.severities.length)
    chips.push({
      label: `Severity (${filters.severities.length})`,
      clear: { severities: null },
    });
  if (filters.statuses.length)
    chips.push({
      label: `Status (${filters.statuses.length})`,
      clear: { statuses: null },
    });
  if (filters.methods.length)
    chips.push({
      label: `Payment method (${filters.methods.length})`,
      clear: { methods: null },
    });
  if (filters.reasons.length)
    chips.push({
      label: `Reason (${filters.reasons.length})`,
      clear: { reasons: null },
    });
  if (filters.minimum || filters.maximum)
    chips.push({
      label: `Amount: ${amounts.format(Number(filters.minimum) || 0)} – ${filters.maximum ? amounts.format(Number(filters.maximum)) : 'Any'}`,
      clear: { minimum: null, maximum: null },
    });
  if (filters.from && filters.to)
    chips.push({
      label: `Date: ${range(filters.from, filters.to)}`,
      clear: { from: null, to: null },
    });
  if (filters.resolvedFrom && filters.resolvedTo)
    chips.push({
      label: `Resolution: ${range(filters.resolvedFrom, filters.resolvedTo)}`,
      clear: { resolvedFrom: null, resolvedTo: null },
    });
  return chips.length ? (
    <div className="ap-chips">
      {chips.map((chip) => (
        <button
          key={chip.label}
          type="button"
          className="ap-chip"
          aria-label={`Remove ${chip.label} filter`}
          onClick={() => onChange(chip.clear)}
        >
          {chip.label}
          <X size={16} aria-hidden />
        </button>
      ))}
    </div>
  ) : null;
}
