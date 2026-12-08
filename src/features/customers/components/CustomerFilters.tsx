import { useState, type RefObject } from 'react';
import { CustomerPopover } from './CustomerPopover';
import { CustomerButton } from './CustomerUi';
import type { CustomerFilters as Filters } from '../types/customer';
function RangeFields({
  label,
  min,
  max,
  onChange,
  maximum,
}: {
  label: string;
  min: string;
  max: string;
  onChange: (min: string, max: string) => void;
  maximum: number;
}) {
  return (
    <fieldset className="customer-range">
      <legend>{label}</legend>
      <div>
        <input
          aria-label={`${label} from`}
          type="number"
          min="0"
          step={label === 'Total spend' ? '0.01' : '1'}
          placeholder="From"
          value={min}
          onChange={(event) => onChange(event.target.value, max)}
        />
        <input
          aria-label={`${label} to`}
          type="number"
          min="0"
          step={label === 'Total spend' ? '0.01' : '1'}
          placeholder="To"
          value={max}
          onChange={(event) => onChange(min, event.target.value)}
        />
      </div>
      <div className="customer-range-sliders">
        <input
          type="range"
          aria-label={`Minimum ${label.toLowerCase()}`}
          min="0"
          max={maximum}
          value={min || 0}
          onChange={(event) => onChange(event.target.value, max)}
        />
        <input
          type="range"
          aria-label={`Maximum ${label.toLowerCase()}`}
          min="0"
          max={maximum}
          value={max || maximum}
          onChange={(event) => onChange(min, event.target.value)}
        />
      </div>
    </fieldset>
  );
}
export function CustomerFilters({
  anchor,
  filters,
  locations,
  segments,
  onApply,
  onClose,
}: {
  anchor: RefObject<HTMLElement | null>;
  filters: Filters;
  locations: string[];
  segments: string[];
  onApply: (filters: Filters) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(filters),
    [error, setError] = useState('');
  const dates = draft.from || draft.to ? 'custom' : 'all';
  function change(key: keyof Filters, value: string) {
    setDraft((current) => ({ ...current, [key]: value }));
    setError('');
  }
  return (
    <CustomerPopover
      anchor={anchor}
      title="Filters"
      onClose={onClose}
      className="customer-filter-panel"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (
            (draft.minOrders &&
              draft.maxOrders &&
              Number(draft.minOrders) > Number(draft.maxOrders)) ||
            (draft.minSpend &&
              draft.maxSpend &&
              Number(draft.minSpend) > Number(draft.maxSpend)) ||
            (draft.from && draft.to && draft.from > draft.to)
          ) {
            setError('Enter a range with the minimum before the maximum.');
            return;
          }
          onApply(draft);
        }}
      >
        <div className="customer-filter-fields">
          <label>
            Location
            <select
              value={draft.location}
              onChange={(event) => change('location', event.target.value)}
            >
              <option value="">All Locations</option>
              {locations.map((location) => (
                <option key={location}>{location}</option>
              ))}
            </select>
          </label>
          <RangeFields
            label="Purchase frequency"
            min={draft.minOrders}
            max={draft.maxOrders}
            maximum={100}
            onChange={(min, max) =>
              setDraft((current) => ({
                ...current,
                minOrders: min,
                maxOrders: max,
              }))
            }
          />
          <label>
            Date range
            <select
              value={dates}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  from: event.target.value === 'all' ? '' : '2027-07-01',
                  to: event.target.value === 'all' ? '' : '2027-07-31',
                }))
              }
            >
              <option value="all">All Dates</option>
              <option value="custom">Custom dates</option>
            </select>
          </label>
          {dates === 'custom' && (
            <div className="customer-date-fields">
              <label>
                From
                <input
                  type="date"
                  value={draft.from}
                  onChange={(event) => change('from', event.target.value)}
                />
              </label>
              <label>
                To
                <input
                  type="date"
                  value={draft.to}
                  onChange={(event) => change('to', event.target.value)}
                />
              </label>
            </div>
          )}
          <label>
            Assigned segment
            <select
              value={draft.segment}
              onChange={(event) => change('segment', event.target.value)}
            >
              <option value="">All Segments</option>
              {segments.map((segment) => (
                <option key={segment}>{segment}</option>
              ))}
            </select>
          </label>
          <RangeFields
            label="Total spend"
            min={draft.minSpend}
            max={draft.maxSpend}
            maximum={5000}
            onChange={(min, max) =>
              setDraft((current) => ({
                ...current,
                minSpend: min,
                maxSpend: max,
              }))
            }
          />
          {error && (
            <p role="alert" className="customer-error">
              {error}
            </p>
          )}
        </div>
        <footer>
          <CustomerButton onClick={onClose}>Cancel</CustomerButton>
          <CustomerButton type="submit" variant="primary">
            Apply
          </CustomerButton>
        </footer>
      </form>
    </CustomerPopover>
  );
}
