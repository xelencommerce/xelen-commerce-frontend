import { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  EllipsisVertical,
} from 'lucide-react';
import { Badge, MerchantCard } from './Primitives';
import type { SampleAction, TableData, Tone } from '../../types/dashboard';
function statusTone(value: string): Tone {
  return ['Live', 'Confirmed', 'Resolved'].includes(value)
    ? 'positive'
    : ['Open', 'Rescheduled'].includes(value)
      ? 'info'
      : ['Awaiting', 'Paused', 'In Progress'].includes(value)
        ? 'warning'
        : 'neutral';
}
export function SampleTable({
  data,
  onAction,
  readOnly = false,
}: {
  data: TableData;
  onAction: SampleAction;
  readOnly?: boolean;
}) {
  const [page, setPage] = useState(1),
    [size, setSize] = useState(10),
    [sort, setSort] = useState<{ column: number; direction: 1 | -1 } | null>(
      null,
    );
  const sorted = useMemo(() => {
    const rows = [...data.rows];
    if (sort)
      rows.sort((a, b) => {
        const av = a.cells[sort.column] ?? '',
          bv = b.cells[sort.column] ?? '';
        const an = Number(av.replace(/[$,#]/g, '')),
          bn = Number(bv.replace(/[$,#]/g, ''));
        return (
          (Number.isFinite(an) && Number.isFinite(bn)
            ? an - bn
            : av.localeCompare(bv, 'en-US', { numeric: true })) * sort.direction
        );
      });
    return rows;
  }, [data.rows, sort]);
  const total = Math.max(1, Math.ceil(sorted.length / size)),
    current = Math.min(page, total),
    items = sorted.slice((current - 1) * size, current * size);
  return (
    <MerchantCard className="md-sample-table">
      <header>
        <h3>
          {data.title}
          {data.badge && (
            <Badge tone={data.badge.includes('open') ? 'info' : 'neutral'}>
              {data.badge}
            </Badge>
          )}
        </h3>
      </header>
      <div className="md-table-scroll">
        <table>
          <thead>
            <tr>
              {data.columns.map((name, index) => (
                <th
                  key={name}
                  scope="col"
                  aria-sort={
                    sort?.column === index
                      ? sort.direction === 1
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                >
                  <button
                    type="button"
                    onClick={() => {
                      setPage(1);
                      setSort({
                        column: index,
                        direction:
                          sort?.column === index && sort.direction === 1
                            ? -1
                            : 1,
                      });
                    }}
                  >
                    {name}
                    {[
                      'Rank',
                      'Date & time',
                      'Opened',
                      'Resolved',
                      'Price',
                      'Sales',
                      'Revenue',
                    ].includes(name) && <ArrowDownUp size={14} />}
                  </button>
                </th>
              ))}
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((row) => (
              <tr key={row.id}>
                {row.cells.map((cell, i) => (
                  <td key={i}>
                    {i === row.status ? (
                      <Badge tone={statusTone(cell)}>{cell}</Badge>
                    ) : (
                      cell
                    )}
                  </td>
                ))}
                <td>
                  <details
                    className="md-row-menu"
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') {
                        event.currentTarget.open = false;
                        event.currentTarget.querySelector('summary')?.focus();
                      }
                    }}
                  >
                    <summary
                      aria-label={`Actions for ${row.cells[0]}`}
                      aria-disabled={readOnly}
                      onClick={(event) => {
                        if (readOnly) event.preventDefault();
                      }}
                    >
                      <EllipsisVertical size={20} />
                    </summary>
                    <div>
                      <button
                        type="button"
                        disabled={readOnly}
                        onClick={(event) => {
                          event.currentTarget.closest('details')!.open = false;
                          onAction(
                            `${data.title} · ${row.cells[0]}`,
                            `${row.cells.join(' · ')}. This is a sample record; no real business record has been accessed.`,
                          );
                        }}
                      >
                        View details
                      </button>
                    </div>
                  </details>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <footer className="md-table-footer">
        <span>
          Total items: <strong>{sorted.length}</strong>
        </span>
        <nav aria-label={`${data.title} pages`}>
          <button
            type="button"
            aria-label={`Previous ${data.title} page`}
            disabled={current === 1}
            onClick={() => setPage(current - 1)}
          >
            <ChevronLeft size={16} />
          </button>
          {Array.from({ length: total }, (_, i) => i + 1).map((number) => (
            <button
              type="button"
              key={number}
              aria-label={`${data.title} page ${number}`}
              aria-current={number === current ? 'page' : undefined}
              onClick={() => setPage(number)}
            >
              {number}
            </button>
          ))}
          <button
            type="button"
            aria-label={`Next ${data.title} page`}
            disabled={current === total}
            onClick={() => setPage(current + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </nav>
        <label>
          Show per page
          <select
            aria-label={`${data.title} rows per page`}
            value={size}
            onChange={(event) => {
              setPage(1);
              setSize(Number(event.target.value));
            }}
          >
            {[10, 20, 50].map((number) => (
              <option key={number}>{number}</option>
            ))}
          </select>
        </label>
      </footer>
    </MerchantCard>
  );
}
