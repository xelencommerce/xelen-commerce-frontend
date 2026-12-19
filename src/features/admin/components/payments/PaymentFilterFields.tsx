import { useCallback, useState, type CSSProperties } from 'react';
import { CalendarDays } from 'lucide-react';
import { DateRangePicker } from '@/components/common/DateRangePicker';
import { displayDate } from '../../lib/dashboard-dates';
import { PAYMENTS_REFERENCE_TODAY } from '../../data/payments';

export function PaymentAmountField({
  minimum,
  maximum,
  onChange,
  sliderMaximum = 10000,
  currency = true,
  name = 'amount',
}: {
  sliderMaximum?: number;
  currency?: boolean;
  name?: string;
  minimum: string;
  maximum: string;
  onChange: (value: { minimum: string; maximum: string }) => void;
}) {
  const lower = Math.max(0, Math.min(sliderMaximum, Number(minimum) || 0));
  const upper = Math.max(
    0,
    Math.min(
      sliderMaximum,
      maximum === '' ? sliderMaximum : Number(maximum) || 0,
    ),
  );
  return (
    <fieldset className="ap-amount-field">
      <legend>{name} range</legend>
      <div>
        {(['minimum', 'maximum'] as const).map((key, index) => (
          <label key={key}>
            {currency && <span>$</span>}
            <input
              aria-label={`${index === 0 ? 'Minimum' : 'Maximum'} ${name}`}
              inputMode={currency ? 'decimal' : 'numeric'}
              placeholder={index ? 'No limit' : '0'}
              value={key === 'minimum' ? minimum : maximum}
              onChange={(event) =>
                onChange({ minimum, maximum, [key]: event.target.value })
              }
            />
          </label>
        ))}
      </div>
      <div
        className="ap-range-inputs"
        style={
          {
            '--ap-range-start': `${(lower / sliderMaximum) * 100}%`,
            '--ap-range-end': `${(upper / sliderMaximum) * 100}%`,
          } as CSSProperties
        }
      >
        <input
          type="range"
          aria-label={`Minimum ${name} slider`}
          min={0}
          max={sliderMaximum}
          step={1}
          value={lower}
          onChange={(event) =>
            onChange({ minimum: event.target.value, maximum })
          }
        />
        <input
          type="range"
          aria-label={`Maximum ${name} slider`}
          min={0}
          max={sliderMaximum}
          step={1}
          value={upper}
          onChange={(event) =>
            onChange({ minimum, maximum: event.target.value })
          }
        />
      </div>
    </fieldset>
  );
}
export function PaymentDateField({
  label = 'Date Range',
  name = 'Payment date range',
  referenceStart = '2027-06-21',
  referenceEnd = PAYMENTS_REFERENCE_TODAY,
  from,
  to,
  onChange,
}: {
  label?: string;
  name?: string;
  referenceStart?: string;
  referenceEnd?: string;
  from: string;
  to: string;
  onChange: (range: { from: string; to: string }) => void;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const text =
    from && to
      ? from === referenceStart && to === referenceEnd
        ? 'Last 30 days'
        : `${displayDate(from)} – ${displayDate(to)}`
      : 'Any date';
  return (
    <div
      className="ap-field ap-date-field"
      data-date-range-control
      data-open={open}
    >
      <span>{label}</span>
      <button
        type="button"
        className="ap-field-control"
        aria-label={name}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span data-placeholder={!from}>{text}</span>
        <CalendarDays size={20} aria-hidden />
      </button>
      {from && (
        <button
          type="button"
          className="ap-text-button"
          onClick={() => onChange({ from: '', to: '' })}
        >
          Clear {label === 'Date Range' ? 'dates' : label.toLowerCase()}
        </button>
      )}
      {open && (
        <DateRangePicker
          value={{
            start: from || referenceStart,
            end: to || referenceEnd,
          }}
          today={referenceEnd}
          onClose={close}
          onApply={(range) => {
            onChange({ from: range.start, to: range.end });
            close();
          }}
        />
      )}
    </div>
  );
}
