import { useState, type RefObject } from 'react';
import { AnchoredPopover } from '@/components/common/AnchoredPopover';
import { Button } from '@/components/ui/Button';
import { paymentReference } from '../../data/payments';
import {
  pendingPayments,
  refundPayments,
  chargebackPayments,
} from '../../data/payment-operations';
import { riskFlags } from '../../data/payment-risk';
import { failedPayments } from '../../data/failed-payments';
import { refundReasons } from '../../data/refund-reasons';
import { validRange } from '../../lib/dashboard-dates';
import {
  paymentMethods,
  settlementStatuses,
  transactionStatuses,
  type PaymentFilters as Filters,
} from '../../types/payments';
import type { PaymentSection } from '../../types/payment-operations';
import { PaymentSelect } from './PaymentControls';
import { PaymentAmountField, PaymentDateField } from './PaymentFilterFields';

const sources = {
  ...paymentReference,
  pending: pendingPayments,
  refunds: refundPayments,
  chargebacks: chargebackPayments,
  failed: failedPayments,
  risk: riskFlags,
};
const statusesByTab: Record<
  Exclude<PaymentSection, 'reporting'>,
  readonly string[]
> = {
  risk: ['Open', 'Under review', 'Dismissed'],
  failed: ['Retry scheduled', 'No retry', 'Retried'],
  ledger: transactionStatuses,
  settlements: settlementStatuses,
  pending: ['Pending', 'Flagged'],
  refunds: ['Completed', 'Processing', 'Declined'],
  chargebacks: ['Open', 'Under review', 'Won', 'Lost'],
};
export function PaymentFilters({
  anchor,
  value,
  tab,
  onApply,
  onClose,
}: {
  anchor: RefObject<HTMLElement | null>;
  value: Filters;
  tab: Exclude<PaymentSection, 'reporting'>;
  onApply: (filters: Filters) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState('');
  const merchants = [
    ...new Set(sources[tab].slice(0, 10).map((row) => row.merchant)),
  ];
  const statuses = statusesByTab[tab];
  const reasons =
    tab === 'failed'
      ? [...new Set(failedPayments.slice(0, 10).map((row) => row.reason))]
      : tab === 'chargebacks'
        ? [...new Set(chargebackPayments.slice(0, 10).map((row) => row.reason))]
        : [...refundReasons];
  const select = (
    label: string,
    values: readonly string[],
    selected: string[],
    onChange: (values: string[]) => void,
    placeholder: string,
  ) => (
    <PaymentSelect
      label={label}
      options={values.map((value) => ({ value, label: value }))}
      selected={selected}
      onChange={onChange}
      placeholder={placeholder}
    />
  );
  const statusField = (
    <div className="ap-field">
      <span>Status</span>
      {select(
        'Status filter',
        statuses,
        draft.statuses,
        (statuses) => setDraft({ ...draft, statuses }),
        'All statuses',
      )}
    </div>
  );
  const reasonField = (
    <div className="ap-field">
      <span>
        {tab === 'refunds'
          ? 'Reason category'
          : tab === 'failed'
            ? 'Failure reason'
            : 'Dispute reason'}
      </span>
      {select(
        'Reason filter',
        reasons,
        draft.reasons,
        (reasons) => setDraft({ ...draft, reasons }),
        'All reasons',
      )}
    </div>
  );
  const amountField = (
    <PaymentAmountField
      sliderMaximum={tab === 'failed' ? 400 : 10000}
      minimum={draft.minimum}
      maximum={draft.maximum}
      onChange={(amounts) => setDraft({ ...draft, ...amounts })}
    />
  );
  const numeric = (value: string) =>
    !value || /^\d+(?:\.\d{1,2})?$/.test(value);
  function apply() {
    if (
      !numeric(draft.minimum) ||
      !numeric(draft.maximum) ||
      (draft.minimum &&
        draft.maximum &&
        Number(draft.minimum) > Number(draft.maximum))
    ) {
      setError(
        'Enter a valid amount range. The minimum must not exceed the maximum.',
      );
      return;
    }
    for (const [start, end] of [
      [draft.from, draft.to],
      [draft.resolvedFrom, draft.resolvedTo],
    ]) {
      if ((start || end) && !validRange({ start: start!, end: end! })) {
        setError('Select a valid start and end date.');
        return;
      }
    }
    onApply(draft);
  }
  return (
    <AnchoredPopover
      anchor={anchor}
      title="Filters"
      width={400}
      onClose={onClose}
      className="ap-popover ap-filters"
      closeButtonClassName="ap-icon-button"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          apply();
        }}
      >
        <div className="ap-filter-fields">
          <div className="ap-field">
            <span>Merchant</span>
            {select(
              'Merchant filter',
              merchants,
              draft.merchants,
              (merchants) => setDraft({ ...draft, merchants }),
              'All merchants',
            )}
          </div>
          {tab === 'risk' ? (
            <>
              <div className="ap-field">
                <span>Flag type</span>
                {select(
                  'Flag type filter',
                  [...new Set(riskFlags.map((row) => row.type))],
                  draft.flagTypes,
                  (flagTypes) => setDraft({ ...draft, flagTypes }),
                  'All types',
                )}
              </div>
              <div className="ap-field">
                <span>Severity</span>
                {select(
                  'Severity filter',
                  ['Critical', 'High', 'Medium'],
                  draft.severities,
                  (severities) => setDraft({ ...draft, severities }),
                  'All severities',
                )}
              </div>
              {statusField}
            </>
          ) : tab === 'failed' ? (
            <>
              <div className="ap-field">
                <span>Customer</span>
                {select(
                  'Customer filter',
                  failedPayments.slice(0, 10).map((row) => row.customer),
                  draft.customers,
                  (customers) => setDraft({ ...draft, customers }),
                  'All customers',
                )}
              </div>
              {amountField}
              {reasonField}
            </>
          ) : tab === 'chargebacks' ? (
            <>
              {amountField}
              {reasonField}
              {statusField}
            </>
          ) : tab === 'refunds' ? (
            <>
              {reasonField}
              {statusField}
            </>
          ) : (
            <>
              {statusField}
              {tab === 'ledger' && (
                <div className="ap-field">
                  <span>Payment method</span>
                  {select(
                    'Payment method filter',
                    paymentMethods,
                    draft.methods,
                    (methods) => setDraft({ ...draft, methods }),
                    'All payment methods',
                  )}
                </div>
              )}
              {(tab === 'ledger' || tab === 'pending') && amountField}
            </>
          )}
          {tab === 'chargebacks' ? (
            <div className="ap-date-pair">
              <PaymentDateField
                label="Filing date"
                name="Chargeback filing date range"
                from={draft.from}
                to={draft.to}
                onChange={(range) => setDraft({ ...draft, ...range })}
              />
              <PaymentDateField
                label="Resolution date"
                name="Chargeback resolution date range"
                from={draft.resolvedFrom}
                to={draft.resolvedTo}
                onChange={(range) =>
                  setDraft({
                    ...draft,
                    resolvedFrom: range.from,
                    resolvedTo: range.to,
                  })
                }
              />
            </div>
          ) : (
            <PaymentDateField
              label={tab === 'failed' ? 'Timestamp' : 'Date Range'}
              from={draft.from}
              to={draft.to}
              onChange={(range) => setDraft({ ...draft, ...range })}
            />
          )}
          {error && (
            <p role="alert" className="ap-error">
              {error}
            </p>
          )}
        </div>
        <footer>
          <Button className="ap-button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button className="ap-button ap-primary" type="submit">
            Apply
          </Button>
        </footer>
      </form>
    </AnchoredPopover>
  );
}
