import { useCallback, useRef, useState } from 'react';
import {
  ArrowDownUp,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
} from 'lucide-react';
import { AnchoredPopover } from '@/components/common/AnchoredPopover';
import { StatusBadge, type StatusTone } from '@/components/ui/StatusBadge';
import type { PaymentStatus } from '../../types/payments';

export function PaymentBadge({
  status,
}: {
  status:
    | PaymentStatus
    | 'Critical'
    | 'High'
    | 'Medium'
    | 'Dismissed'
    | 'Active'
    | 'Fulfilled'
    | 'Deposited'
    | 'Flagged'
    | 'Declined'
    | 'Open'
    | 'Under review'
    | 'Won'
    | 'Lost'
    | 'Retry scheduled'
    | 'No retry'
    | 'Retried';
}) {
  const tone: StatusTone = [
    'Completed',
    'Fulfilled',
    'Deposited',
    'Active',
    'Won',
  ].includes(status)
    ? 'positive'
    : [
          'Failed',
          'Disputed',
          'Critical',
          'Flagged',
          'Declined',
          'Lost',
        ].includes(status)
      ? 'negative'
      : ['Pending', 'High', 'Open', 'Under review', 'Retry scheduled'].includes(
            status,
          )
        ? 'warning'
        : ['Processing', 'Medium', 'Retried'].includes(status)
          ? 'info'
          : 'neutral';
  return (
    <StatusBadge className="ap-badge" tone={tone} data-status={status}>
      {status}
    </StatusBadge>
  );
}

export function PaymentSelect({
  label,
  options,
  selected,
  onChange,
  placeholder,
  multiple = true,
  menuClassName = '',
  menuOffset = 8,
  menuWidth,
  menuAlign = 'end',
}: {
  label: string;
  options: { value: string; label: string }[];
  selected: string[];
  onChange: (values: string[]) => void;
  placeholder: string;
  multiple?: boolean;
  menuClassName?: string;
  menuOffset?: number;
  menuWidth?: number;
  menuAlign?: 'start' | 'end';
}) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [width, setWidth] = useState(358);
  const close = useCallback(() => setOpen(false), []);
  const selectedLabels = options
    .filter((option) => selected.includes(option.value))
    .map((option) => option.label);
  const text =
    !selected.length || (multiple && selected.length === options.length)
      ? placeholder
      : selectedLabels.length <= 2
        ? selectedLabels.join(', ')
        : `${selected.length} selected`;
  return (
    <div className="ap-select-control">
      <button
        ref={anchor}
        type="button"
        className="ap-field-control"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(event) => {
          setWidth(event.currentTarget.getBoundingClientRect().width);
          setOpen((value) => !value);
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setWidth(event.currentTarget.getBoundingClientRect().width);
            setOpen(true);
          }
        }}
      >
        <span data-placeholder={!selected.length && !multiple}>{text}</span>
        <ChevronsUpDown size={22} aria-hidden />
      </button>
      {open && (
        <AnchoredPopover
          anchor={anchor}
          title={`${label} options`}
          width={menuWidth ?? width}
          align={menuAlign}
          menu
          offset={menuOffset}
          portal={false}
          onClose={close}
          className={`ap-popover ap-options ${menuClassName}`}
        >
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role={multiple ? 'menuitemcheckbox' : 'menuitemradio'}
              aria-checked={selected.includes(option.value)}
              onClick={() => {
                onChange(
                  multiple
                    ? selected.includes(option.value)
                      ? selected.filter((value) => value !== option.value)
                      : [...selected, option.value]
                    : [option.value],
                );
                if (!multiple) close();
              }}
            >
              <span>{option.label}</span>
              <Check
                size={16}
                aria-hidden
                style={{
                  visibility: selected.includes(option.value)
                    ? 'visible'
                    : 'hidden',
                }}
              />
            </button>
          ))}
        </AnchoredPopover>
      )}
    </div>
  );
}

export function PaymentSortButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button type="button" className="ap-sort" onClick={onClick}>
      {label}
      <ArrowDownUp size={15} aria-hidden />
    </button>
  );
}

export function PaymentPagination({
  total,
  page,
  size,
  onPage,
  onSize,
  label = 'Payments',
  sizes = [10, 25, 50],
}: {
  total: number;
  page: number;
  size: number;
  onPage: (page: number) => void;
  onSize: (size: number) => void;
  label?: string;
  sizes?: number[];
}) {
  const count = Math.max(1, Math.ceil(total / size));
  const numbers = [...new Set([1, 2, 3, page - 1, page, page + 1, count])]
    .filter((value) => value > 0 && value <= count)
    .sort((a, b) => a - b);
  return (
    <footer className="ap-pagination">
      <p>
        Total items: <strong>{total.toLocaleString('en-US')}</strong>
      </p>
      <nav aria-label={`${label} pagination`}>
        <button
          type="button"
          aria-label={`Previous ${label.toLowerCase()} page`}
          disabled={page === 1}
          onClick={() => onPage(page - 1)}
        >
          <ChevronLeft size={18} />
        </button>
        {numbers.map((value, index) => (
          <span key={value}>
            {index > 0 && value > numbers[index - 1]! + 1 && (
              <span className="ap-page-gap">…</span>
            )}
            <button
              type="button"
              aria-label={`${label} page ${value}`}
              aria-current={page === value ? 'page' : undefined}
              onClick={() => onPage(value)}
            >
              {value}
            </button>
          </span>
        ))}
        <button
          type="button"
          aria-label={`Next ${label.toLowerCase()} page`}
          disabled={page >= count}
          onClick={() => onPage(page + 1)}
        >
          <ChevronRight size={18} />
        </button>
      </nav>
      <label>
        Show per page{' '}
        <select
          aria-label={`${label} page size`}
          value={size}
          onChange={(event) => onSize(Number(event.target.value))}
        >
          {sizes.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </label>
    </footer>
  );
}
