import { useEffect, useRef, type ComponentProps } from 'react';
import { Check, Minus, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
export function MerchantListButton({
  className = '',
  variant = 'secondary',
  ...props
}: ComponentProps<typeof Button>) {
  return (
    <Button
      {...props}
      variant={variant}
      data-variant={variant}
      className={`aml-button ${className}`}
    />
  );
}
export function MerchantListCheck({
  label,
  checked,
  mixed = false,
  onChange,
}: {
  label: string;
  checked: boolean;
  mixed?: boolean;
  onChange: (value: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (input.current) input.current.indeterminate = mixed;
  }, [mixed]);
  return (
    <span className="aml-check">
      <input
        ref={input}
        aria-label={label}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      {mixed ? (
        <Minus size={18} aria-hidden />
      ) : (
        <Check size={18} aria-hidden />
      )}
    </span>
  );
}
export function MerchantListPagination({
  total,
  page,
  size,
  onPage,
  onSize,
}: {
  total: number;
  page: number;
  size: number;
  onPage: (page: number) => void;
  onSize: (size: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / size));
  const candidates = [...new Set([1, 2, 3, page - 1, page, page + 1, pages])]
    .filter((value) => value >= 1 && value <= pages)
    .sort((a, b) => a - b);
  return (
    <footer className="aml-pagination">
      <p>
        Total items: <strong>{total.toLocaleString('en-US')}</strong>
      </p>
      <nav aria-label="Merchant list pagination">
        <button
          type="button"
          aria-label="Previous merchant list page"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
        >
          <ChevronLeft size={18} />
        </button>
        {candidates.map((value, index) => (
          <span key={value}>
            {index > 0 && value > candidates[index - 1]! + 1 && (
              <span className="aml-page-gap">…</span>
            )}
            <button
              type="button"
              aria-label={`Merchant list page ${value}`}
              aria-current={page === value ? 'page' : undefined}
              onClick={() => onPage(value)}
            >
              {value}
            </button>
          </span>
        ))}
        <button
          type="button"
          aria-label="Next merchant list page"
          disabled={page >= pages}
          onClick={() => onPage(page + 1)}
        >
          <ChevronRight size={18} />
        </button>
      </nav>
      <label>
        Show per page{' '}
        <select
          aria-label="Merchant list page size"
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
