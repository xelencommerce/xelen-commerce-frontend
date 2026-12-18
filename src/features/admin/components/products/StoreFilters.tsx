import { useState, type RefObject } from 'react';
import { X } from 'lucide-react';
import { AnchoredPopover } from '@/components/common/AnchoredPopover';
import { Button } from '@/components/ui/Button';
import { PaymentSelect } from '../payments/PaymentControls';
import {
  PaymentAmountField,
  PaymentDateField,
} from '../payments/PaymentFilterFields';
import { storeFilterDefinitions } from '../../data/store-filters';
import { validateStoreFilters } from '../../lib/products-store';
import type {
  StoreFilters as Filters,
  StoreRow,
  StoreSection,
} from '../../types/products-store';
export function StoreFilters({
  section,
  rows,
  value,
  anchor,
  onClose,
  onApply,
}: {
  section: StoreSection;
  rows: StoreRow[];
  value: Filters;
  anchor: RefObject<HTMLElement | null>;
  onClose: () => void;
  onApply: (value: Filters) => void;
}) {
  const [draft, setDraft] = useState<Filters>({
    ...value,
    minimum: value.minimum || (section === 'catalogue' ? '24' : '0'),
    maximum:
      value.maximum ||
      (section === 'catalogue'
        ? '240'
        : section === 'inventory'
          ? '2500'
          : '1000'),
  });
  const [error, setError] = useState('');
  const amounts = section !== 'returns';
  return (
    <AnchoredPopover
      anchor={anchor}
      title="Filters"
      width={400}
      className="ap-popover ap-filters ps-filters"
      closeButtonClassName="ap-icon-button"
      onClose={onClose}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const message = validateStoreFilters(draft, section);
          if (message) {
            setError(message);
            return;
          }
          onApply(draft);
        }}
      >
        <div className="ap-filter-fields">
          {storeFilterDefinitions(section, rows).map((field) => (
            <div className="ap-field" key={field.key}>
              <span>{field.label}</span>
              <PaymentSelect
                label={field.label + ' filter'}
                options={field.options.map((value) => ({
                  value,
                  label: value,
                }))}
                selected={draft[field.key]}
                placeholder={field.placeholder}
                onChange={(values) =>
                  setDraft({ ...draft, [field.key]: values })
                }
              />
            </div>
          ))}
          {amounts && (
            <div className="ps-range-field">
              <div className="ps-range-labels">
                <span>
                  Min{' '}
                  {section === 'inventory'
                    ? 'stock'
                    : section === 'orders'
                      ? 'order value'
                      : 'price'}
                </span>
                <span>
                  Max{' '}
                  {section === 'inventory'
                    ? 'stock'
                    : section === 'orders'
                      ? 'order value'
                      : 'price'}
                </span>
              </div>
              <PaymentAmountField
                currency={section !== 'inventory'}
                minimum={draft.minimum}
                maximum={draft.maximum}
                sliderMaximum={
                  section === 'inventory'
                    ? 2500
                    : section === 'orders'
                      ? 1000
                      : 400
                }
                onChange={(value) => setDraft({ ...draft, ...value })}
              />
            </div>
          )}
          {(section === 'catalogue' || section === 'returns') && (
            <PaymentDateField
              label={section === 'catalogue' ? 'Date Created' : 'Request date'}
              name="Store date range"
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
          <Button variant="secondary" className="ap-button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className="ap-button ap-primary">
            Apply
          </Button>
        </footer>
      </form>
    </AnchoredPopover>
  );
}
export function StoreFilterChips({
  section,
  rows,
  value,
  onChange,
}: {
  section: StoreSection;
  rows: StoreRow[];
  value: Filters;
  onChange: (value: Filters) => void;
}) {
  const selected = storeFilterDefinitions(section, rows).filter(
    (field) => value[field.key].length,
  );
  const range = !!value.minimum || !!value.maximum;
  return selected.length || range || value.from ? (
    <div className="ap-filter-chips">
      {selected.map((field) => (
        <button
          key={field.key}
          type="button"
          onClick={() => onChange({ ...value, [field.key]: [] })}
          aria-label={'Remove ' + field.label + ' filter'}
        >
          {field.label}
          {value[field.key].length > 1
            ? ' (' + value[field.key].length + ')'
            : ': ' + value[field.key][0]}
          <X size={15} />
        </button>
      ))}
      {range && (
        <button
          type="button"
          onClick={() => onChange({ ...value, minimum: '', maximum: '' })}
          aria-label="Remove range filter"
        >
          {section === 'inventory' ? 'Stock' : 'Value'}:{' '}
          {section === 'inventory' ? '' : '$'}
          {value.minimum || '0'} – {section === 'inventory' ? '' : '$'}
          {value.maximum || 'Any'}
          <X size={15} />
        </button>
      )}
      {value.from && (
        <button
          type="button"
          onClick={() => onChange({ ...value, from: '', to: '' })}
          aria-label="Remove date filter"
        >
          {value.from} – {value.to}
          <X size={15} />
        </button>
      )}
    </div>
  ) : null;
}
