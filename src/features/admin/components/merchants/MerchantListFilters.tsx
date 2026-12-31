import { useState, type RefObject, type CSSProperties } from 'react';
import { CalendarDays } from 'lucide-react';
import { AnchoredPopover } from '@/components/common/AnchoredPopover';
import { DateRangePicker } from '@/components/common/DateRangePicker';
import { displayDate } from '../../lib/dashboard-dates';
import {
  merchantStatuses,
  merchantPlans,
  type MerchantListFilters as Filters,
  type MerchantStatus,
  type MerchantPlan,
} from '../../types/merchant-list';
import { MerchantMultiSelect } from './MerchantMultiSelect';
import { MerchantListButton } from './MerchantListControls';
import { MERCHANT_REFERENCE_TODAY } from '../../data/merchant-list';
const filterPlans = [...merchantPlans, 'Premium'] as const;
export function MerchantListFilters({
  anchor,
  value,
  onApply,
  onClose,
}: {
  anchor: RefObject<HTMLElement | null>;
  value: Filters;
  onApply: (filters: Filters) => void;
  onClose: () => void;
}) {
  const [statuses, setStatuses] = useState<string[]>(
    value.statuses ?? [...merchantStatuses],
  );
  const [plans, setPlans] = useState<string[]>(value.plans ?? [...filterPlans]);
  const [channels, setChannels] = useState<string[]>(
    value.channels?.map(String) ?? ['1', '2', '3', '4'],
  );
  const [risk, setRisk] = useState(String(value.maxRisk ?? '9.0'));
  const [range, setRange] = useState({ start: value.start, end: value.end });
  const [calendar, setCalendar] = useState(false);
  const numericRisk = Number(risk);
  const validRisk =
    risk.trim() !== '' &&
    Number.isFinite(numericRisk) &&
    numericRisk >= 0 &&
    numericRisk <= 10;
  return (
    <AnchoredPopover
      anchor={anchor}
      title="Filters"
      width={400}
      onClose={onClose}
      className="aml-popover aml-filters"
      closeButtonClassName="aml-icon-button"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (validRisk)
            onApply({
              statuses: statuses as MerchantStatus[],
              plans: plans as MerchantPlan[],
              channels: channels.map(Number),
              maxRisk: numericRisk,
              ...range,
            });
        }}
      >
        <div className="aml-filter-fields">
          <div className="aml-field">
            <span id="aml-status-label">Verification Status</span>
            <MerchantMultiSelect
              label="Verification Status"
              values={merchantStatuses.map((value) => ({
                value,
                label: value,
              }))}
              selected={statuses}
              onChange={setStatuses}
              allLabel="All Statuses"
            />
          </div>
          <div className="aml-field">
            <span>Subscription Plan</span>
            <MerchantMultiSelect
              label="Subscription Plan"
              values={filterPlans.map((value) => ({ value, label: value }))}
              selected={plans}
              onChange={setPlans}
              allLabel="All Plans"
            />
          </div>
          <div className="aml-field aml-risk-field">
            <label htmlFor="aml-risk">Risk Score Range</label>
            <input
              id="aml-risk"
              type="number"
              min={0}
              max={10}
              step="0.1"
              value={risk}
              onChange={(event) => setRisk(event.target.value)}
              aria-invalid={!validRisk}
            />
            <input
              type="range"
              aria-label="Maximum merchant risk score"
              min={0}
              max={10}
              step="0.1"
              value={validRisk ? numericRisk : 0}
              onChange={(event) =>
                setRisk(event.target.valueAsNumber.toFixed(1))
              }
              style={
                {
                  '--aml-risk-position': `${validRisk ? numericRisk * 10 : 0}%`,
                } as CSSProperties
              }
            />
          </div>
          <div className="aml-field aml-date-field" data-date-range-control>
            <span>Date Range</span>
            <button
              type="button"
              className="aml-field-button"
              aria-label="Merchant joined date range"
              aria-haspopup="dialog"
              aria-expanded={calendar}
              onClick={() => setCalendar((value) => !value)}
            >
              <span>
                {range.start
                  ? `${displayDate(range.start)} – ${displayDate(range.end)}`
                  : 'Any Date'}
              </span>
              <CalendarDays size={22} aria-hidden />
            </button>
            {range.start && (
              <button
                type="button"
                className="aml-clear-date"
                onClick={() => setRange({ start: '', end: '' })}
              >
                Clear dates
              </button>
            )}
            {calendar && (
              <DateRangePicker
                value={
                  range.start
                    ? range
                    : { start: '2027-10-18', end: MERCHANT_REFERENCE_TODAY }
                }
                today={MERCHANT_REFERENCE_TODAY}
                onClose={() => setCalendar(false)}
                onApply={(value) => {
                  setRange(value);
                  setCalendar(false);
                }}
              />
            )}
          </div>
          <div className="aml-field">
            <span>Connected Channels</span>
            <MerchantMultiSelect
              label="Connected Channels"
              values={Array.from({ length: 9 }, (_, value) => ({
                value: String(value),
                label: `${value} ${value === 1 ? 'channel' : 'channels'}`,
              }))}
              selected={channels}
              onChange={setChannels}
              allLabel="All Channels"
            />
          </div>
          {!validRisk && (
            <p className="aml-error" role="alert">
              Enter a risk score from 0 to 10.
            </p>
          )}
        </div>
        <footer>
          <MerchantListButton onClick={onClose}>Cancel</MerchantListButton>
          <MerchantListButton
            type="submit"
            variant="primary"
            disabled={!validRisk}
          >
            Apply
          </MerchantListButton>
        </footer>
      </form>
    </AnchoredPopover>
  );
}
