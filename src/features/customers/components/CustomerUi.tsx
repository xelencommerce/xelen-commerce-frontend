import { useEffect, useRef, type ComponentProps, type ReactNode } from 'react';
import {
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  Menu,
  Minus,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
export function CustomerButton({
  className = '',
  variant = 'secondary',
  ...props
}: ComponentProps<typeof Button>) {
  return (
    <Button
      {...props}
      variant={variant}
      className={`customer-button ${className}`}
    />
  );
}
export function CustomerCheck({
  label,
  checked,
  mixed = false,
  onChange,
  disabled = false,
}: {
  label: string;
  checked: boolean;
  mixed?: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (input.current) input.current.indeterminate = mixed;
  }, [mixed]);
  return (
    <span className="customer-check">
      <span>
        <input
          ref={input}
          disabled={disabled}
          type="checkbox"
          aria-label={label}
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />
        {mixed ? <Minus size={18} /> : <Check size={18} />}
      </span>
    </span>
  );
}
export function CustomerHeader({
  title,
  onMenu,
  onNotifications,
}: {
  title: string;
  onMenu: () => void;
  onNotifications: () => void;
}) {
  return (
    <header className="customer-page-header">
      <div>
        <button
          type="button"
          className="md-icon-button md-mobile-trigger"
          aria-label="Open merchant navigation"
          onClick={onMenu}
        >
          <Menu size={22} />
        </button>
        <h1>{title}</h1>
        <span className="md-sample-label">Sample data</span>
      </div>
      <button
        type="button"
        className="md-icon-button md-notifications"
        aria-label="Notifications"
        onClick={onNotifications}
      >
        <Bell size={23} />
      </button>
    </header>
  );
}
export function CustomerPagination({
  total,
  page,
  size,
  onPage,
  onSize,
  label = 'Customers',
  summary,
}: {
  total: number;
  page: number;
  size: number;
  onPage: (page: number) => void;
  onSize: (size: number) => void;
  label?: string;
  summary?: ReactNode;
}) {
  const pages = Math.max(1, Math.ceil(total / size));
  const current = Math.min(page, pages);
  const candidates = [
    ...new Set([1, 2, 3, current - 1, current, current + 1, pages]),
  ]
    .filter((value) => value >= 1 && value <= pages)
    .sort((a, b) => a - b);
  return (
    <footer className="customer-pagination">
      <span>
        {summary ?? (
          <>
            Total customers: <strong>{total.toLocaleString('en-US')}</strong>
          </>
        )}
      </span>
      <nav aria-label={`${label} pagination`}>
        <button
          type="button"
          aria-label={`Previous ${label} page`}
          disabled={current === 1}
          onClick={() => onPage(current - 1)}
        >
          <ChevronLeft size={18} />
        </button>
        {candidates.map((value, index) => (
          <span key={value}>
            {index > 0 && value > candidates[index - 1]! + 1 && (
              <span className="customer-page-gap">…</span>
            )}
            <button
              type="button"
              aria-label={`${label} page ${value}`}
              aria-current={current === value ? 'page' : undefined}
              onClick={() => onPage(value)}
            >
              {value}
            </button>
          </span>
        ))}
        <button
          type="button"
          aria-label={`Next ${label} page`}
          disabled={current === pages}
          onClick={() => onPage(current + 1)}
        >
          <ChevronRight size={18} />
        </button>
      </nav>
      <label>
        Show per page{' '}
        <select
          aria-label={`${label} per page`}
          value={size}
          onChange={(event) => onSize(Number(event.target.value))}
        >
          {[10, 25, 50].map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </label>
    </footer>
  );
}
