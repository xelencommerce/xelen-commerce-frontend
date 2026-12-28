import type { ReactNode } from 'react';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { PaymentPagination } from './PaymentControls';

export function PaymentListPanel({
  title,
  noun,
  total,
  filtered,
  query,
  onSearch,
  tools,
  chips,
  children,
  page,
  size,
  onPage,
  onSize,
  label,
  searchPlaceholder,
  showTotalLabel = true,
}: {
  title: string;
  noun: string;
  total: number;
  filtered: number;
  query: string;
  onSearch: (value: string) => void;
  tools: ReactNode;
  chips?: ReactNode;
  children: ReactNode;
  page: number;
  size: number;
  onPage: (page: number) => void;
  onSize: (size: number) => void;
  label: string;
  searchPlaceholder?: string;
  showTotalLabel?: boolean;
}) {
  return (
    <section className="dashboard-card ap-list-card" aria-label={label}>
      <header className="ap-card-heading">
        <div>
          <h2>{title}</h2>
          <p>
            {filtered !== total && (
              <>
                <strong>{filtered.toLocaleString('en-US')}</strong>
                {' of '}
              </>
            )}
            {total.toLocaleString('en-US')} {showTotalLabel ? 'total ' : ''}
            {noun}
          </p>
        </div>
        <div className="ap-tools">
          <label className="ap-search">
            <Search size={22} aria-hidden />
            <input
              type="search"
              aria-label={`Search ${noun}`}
              placeholder={searchPlaceholder ?? `Search ${noun}...`}
              value={query}
              onChange={(event) => onSearch(event.target.value)}
            />
          </label>
          {tools}
        </div>
      </header>
      {chips}
      {children}
      <PaymentPagination
        total={filtered}
        page={page}
        size={size}
        label={label}
        onPage={onPage}
        onSize={onSize}
      />
    </section>
  );
}
export function PaymentEmptyState({
  noun,
  onClear,
}: {
  noun: string;
  onClear: () => void;
}) {
  return (
    <div className="ap-empty">
      <h3>No {noun} found</h3>
      <p>Try another search or clear the selected filters.</p>
      <Button className="ap-button" variant="secondary" onClick={onClear}>
        Clear filters
      </Button>
    </div>
  );
}
