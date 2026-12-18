import type { ReactNode } from 'react';
import type { PaymentSort } from '../../types/payments';
import { PaymentSortButton } from './PaymentControls';
import { PaymentCheck } from './PaymentCheck';
export type PaymentColumn<Row, SortKey extends string = PaymentSort['key']> = {
  label: string;
  width?: number;
  sort?: SortKey;
  mono?: boolean;
  render: (row: Row) => ReactNode;
};
export function PaymentDataTable<
  Row extends { id: string },
  SortKey extends string = PaymentSort['key'],
>({
  rows,
  columns,
  label,
  className = '',
  sort = null,
  onSort,
  selection,
  actions,
}: {
  rows: Row[];
  columns: PaymentColumn<Row, SortKey>[];
  label: string;
  className?: string;
  sort?: { key: SortKey; direction: 'asc' | 'desc' } | null;
  onSort?: (key: SortKey) => void;
  actions?: (row: Row) => ReactNode;
  selection?:
    | {
        selected: ReadonlySet<string>;
        onSelect: (id: string, value: boolean) => void;
        onSelectPage: (value: boolean) => void;
        label: string;
      }
    | undefined;
}) {
  const selectedCount = selection
    ? rows.filter((row) => selection.selected.has(row.id)).length
    : 0;
  return (
    <div
      className="ap-table-scroll"
      role="region"
      aria-label={label}
      tabIndex={0}
    >
      <table className={`ap-table ${className}`}>
        <colgroup>
          {selection && <col style={{ width: 48 }} />}
          {columns.map((col) => (
            <col
              key={col.label}
              style={col.width ? { width: col.width } : undefined}
            />
          ))}
          {actions && <col style={{ width: 54 }} />}
        </colgroup>
        <thead>
          <tr>
            {selection && (
              <th scope="col">
                <PaymentCheck
                  label={selection.label}
                  checked={rows.length > 0 && selectedCount === rows.length}
                  mixed={selectedCount > 0 && selectedCount < rows.length}
                  onChange={selection.onSelectPage}
                />
              </th>
            )}
            {columns.map((col) => (
              <th
                key={col.label}
                scope="col"
                aria-sort={
                  col.sort
                    ? sort?.key === col.sort
                      ? sort.direction === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                    : undefined
                }
              >
                {col.sort && onSort ? (
                  <PaymentSortButton
                    label={col.label}
                    onClick={() => onSort(col.sort!)}
                  />
                ) : (
                  col.label
                )}
              </th>
            ))}
            {actions && <th scope="col">Action</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} data-selected={selection?.selected.has(row.id)}>
              {selection && (
                <td>
                  <PaymentCheck
                    label={`Select ${row.id}`}
                    checked={selection.selected.has(row.id)}
                    onChange={(value) => selection.onSelect(row.id, value)}
                  />
                </td>
              )}
              {columns.map((col) => {
                const value = col.render(row);
                return (
                  <td
                    key={col.label}
                    className={col.mono ? 'ap-mono' : undefined}
                    title={typeof value === 'string' ? value : undefined}
                  >
                    {value}
                  </td>
                );
              })}
              {actions && <td className="ap-actions">{actions(row)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
