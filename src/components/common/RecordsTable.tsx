import { useState, type ReactNode } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ListFilter,
  Search,
  ArrowUpDown,
} from 'lucide-react';
import { StatusBadge, type StatusTone } from '@/components/ui/StatusBadge';
import './workspace.css';

function tone(value: string): StatusTone {
  if (
    /^(active|verified|approved|in stock|resolved|completed|connected|qualified|paid|fulfilled|done|closed)$/i.test(
      value,
    )
  )
    return 'positive';
  if (
    /^(critical|blocked|failed|rejected|out of stock|suspended|overdue)$/i.test(
      value,
    )
  )
    return 'negative';
  if (
    /^(pending|invited|high|in progress|pending review|low stock|requested|open|processing)$/i.test(
      value,
    )
  )
    return 'warning';
  if (/^(new|medium|shipped|in transit|under review|contacted)$/i.test(value))
    return 'info';
  return 'neutral';
}
export function RecordsTable({
  title,
  description,
  columns,
  rows,
  actions,
  tools,
  placeholder,
  filter,
  initialSearch = '',
  renderCell,
  empty = 'No results found.',
}: {
  title: string;
  description?: string;
  columns: string[];
  rows: string[][];
  actions?: (row: string[]) => ReactNode;
  tools?: ReactNode;
  placeholder?: string;
  filter?: string | string[];
  initialSearch?: string;
  renderCell?: (row: string[], column: string) => ReactNode;
  empty?: string;
}) {
  const [query, setQuery] = useState(initialSearch);
  const [applied, setApplied] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [filters, setFilters] = useState(false);
  const [sort, setSort] = useState(0);
  const [size, setSize] = useState(10);
  const [page, setPage] = useState(1);
  const options = (
    Array.isArray(filter) ? filter : [filter ?? 'Status']
  ).filter((c) => columns.includes(c));
  const selected = Object.entries(applied).filter(([, value]) => value);
  const cellValues = (row: string[], label: string) =>
    row[columns.indexOf(label)]?.split(', ') ?? [];
  const shown = rows.filter(
    (row) =>
      selected.every(([label, value]) =>
        cellValues(row, label).includes(value),
      ) && row.join(' ').toLowerCase().includes(query.trim().toLowerCase()),
  );
  const index = Math.abs(sort) - 1;
  if (sort)
    shown.sort(
      (a, b) =>
        Math.sign(sort) *
        (a[index] ?? '').localeCompare(b[index] ?? '', 'en', { numeric: true }),
    );
  const pages = Math.max(1, Math.ceil(shown.length / size)),
    current = Math.min(pages, page);
  return (
    <section className="ws-card" aria-label={title}>
      <header className="ws-toolbar">
        <div>
          <h2>{title}</h2>
          <p>
            {query || selected.length
              ? shown.length + ' of ' + rows.length + ' results'
              : (description ?? shown.length + ' results')}
          </p>
        </div>
        <label className="ws-search">
          <Search size={20} color="#9a9a9a" />
          <input
            type="search"
            placeholder={placeholder ?? 'Search...'}
            aria-label={'Search ' + title}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
        </label>
        {options.length > 0 && (
          <button
            className="ws-btn"
            aria-expanded={filters}
            onClick={() => {
              setDraft(applied);
              setFilters(!filters);
            }}
          >
            <ListFilter size={20} />
            Filters{selected.length ? ' (' + selected.length + ')' : ''}
          </button>
        )}
        {tools}
      </header>
      {filters && (
        <form
          className="ws-toolbar ws-table-filters"
          aria-label={title + ' filters'}
          onSubmit={(e) => {
            e.preventDefault();
            setApplied(draft);
            setPage(1);
            setFilters(false);
          }}
        >
          {options.map((label) => (
            <label key={label}>
              {label}
              <select
                className="ws-select"
                value={draft[label] ?? ''}
                onChange={(e) =>
                  setDraft({ ...draft, [label]: e.target.value })
                }
              >
                <option value="">All</option>
                {[...new Set(rows.flatMap((row) => cellValues(row, label)))]
                  .sort()
                  .map((v) => (
                    <option key={v}>{v}</option>
                  ))}
              </select>
            </label>
          ))}
          <button
            type="button"
            className="ws-link"
            onClick={() => {
              setApplied({});
              setDraft({});
              setPage(1);
            }}
          >
            Clear filters
          </button>
          <button
            type="button"
            className="ws-btn"
            onClick={() => setFilters(false)}
          >
            Cancel
          </button>
          <button className="ws-btn primary">Apply</button>
        </form>
      )}
      <div
        className="ws-table"
        tabIndex={0}
        role="region"
        aria-label={title + ' table'}
      >
        <table>
          <thead>
            <tr>
              {columns.map((c, i) => (
                <th
                  key={c}
                  aria-sort={
                    i === index
                      ? sort > 0
                        ? 'ascending'
                        : 'descending'
                      : undefined
                  }
                >
                  <button
                    className="ws-sort"
                    onClick={() => {
                      setSort(sort === i + 1 ? -sort : i + 1);
                      setPage(1);
                    }}
                  >
                    {c}
                    {(i === 0 || index === i) && <ArrowUpDown size={14} />}
                  </button>
                </th>
              ))}
              {actions && <th>Action</th>}
            </tr>
          </thead>
          <tbody>
            {shown.slice((current - 1) * size, current * size).map((row, i) => (
              <tr key={row[0] + '-' + i}>
                {columns.map((column, j) => (
                  <td key={column}>
                    {renderCell?.(row, column) ??
                      (/status|stage|priority|severity|payment$|fulfillment|shipping/i.test(
                        column,
                      ) ? (
                        <StatusBadge tone={tone(row[j] ?? '')}>
                          {row[j]}
                        </StatusBadge>
                      ) : (
                        row[j]
                      ))}
                  </td>
                ))}
                {actions && <td>{actions(row)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!shown.length && (
        <p role="status" className="ws-empty">
          {empty}
        </p>
      )}
      <footer className="ws-pager">
        <span>
          Total items: <strong>{shown.length}</strong>
        </span>
        <nav aria-label={title + ' pagination'} className="ws-actions">
          <button
            className="ws-icon"
            disabled={current === 1}
            aria-label="Previous page"
            onClick={() => setPage(current - 1)}
          >
            <ChevronLeft size={18} />
          </button>
          {Array.from({ length: pages }, (_, i) => (
            <button
              className="ws-icon"
              key={i}
              aria-current={current === i + 1 ? 'page' : undefined}
              onClick={() => setPage(i + 1)}
            >
              {i + 1}
            </button>
          ))}
          <button
            className="ws-icon"
            aria-label="Next page"
            disabled={current === pages}
            onClick={() => setPage(current + 1)}
          >
            <ChevronRight size={18} />
          </button>
        </nav>
        <label>
          Show per page{' '}
          <select
            aria-label={title + ' page size'}
            value={size}
            onChange={(e) => {
              setSize(Number(e.target.value));
              setPage(1);
            }}
          >
            {[10, 25, 50].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      </footer>
    </section>
  );
}
