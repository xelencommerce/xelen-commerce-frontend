import { useCallback, useRef, useState } from 'react';
import { ArrowDownUp, ListFilter, Search } from 'lucide-react';
import { referencePurchases } from '../data/customer-fixtures';
import { customerDate, money } from '../lib/customer-data';
import { CustomerButton, CustomerPagination } from './CustomerUi';
import { CustomerPopover } from './CustomerPopover';
export function CustomerPurchases({ reference }: { reference: boolean }) {
  const [query, setQuery] = useState(''),
    [search, setSearch] = useState(false),
    [filterOpen, setFilterOpen] = useState(false),
    [status, setStatus] = useState('');
  const [page, setPage] = useState(1),
    [size, setSize] = useState(10),
    [sort, setSort] = useState<{
      field: 'cents' | 'payment';
      direction: number;
    } | null>(null);
  const anchor = useRef<HTMLButtonElement>(null),
    close = useCallback(() => setFilterOpen(false), []);
  let purchases = (reference ? referencePurchases : []).filter(
    (purchase) =>
      purchase.id.toLowerCase().includes(query.toLowerCase()) &&
      (!status || purchase.payment === status || purchase.status === status),
  );
  if (sort)
    purchases = [...purchases].sort(
      (a, b) =>
        (sort.field === 'cents'
          ? a.cents - b.cents
          : a.payment.localeCompare(b.payment)) * sort.direction,
    );
  const current = Math.min(
    page,
    Math.max(1, Math.ceil(purchases.length / size)),
  );
  const visible = purchases.slice((current - 1) * size, current * size);
  function sortBy(field: 'cents' | 'payment') {
    setSort((value) => ({
      field,
      direction: value?.field === field ? -value.direction : 1,
    }));
    setPage(1);
  }
  return (
    <section className="customer-profile-card customer-purchases">
      <header>
        <h2>Purchase History</h2>
        <div>
          {search && (
            <input
              aria-label="Search purchases"
              value={query}
              placeholder="Search order ID"
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
            />
          )}
          <button
            type="button"
            className="md-icon-button"
            aria-label="Search purchase history"
            aria-expanded={search}
            onClick={() => setSearch((value) => !value)}
          >
            <Search size={22} />
          </button>
          <button
            ref={anchor}
            type="button"
            className="md-icon-button"
            aria-label="Filter purchase history"
            aria-haspopup="dialog"
            aria-expanded={filterOpen}
            onClick={() => setFilterOpen((value) => !value)}
          >
            <ListFilter size={22} />
          </button>
        </div>
      </header>
      <div
        className="customer-purchase-scroll"
        tabIndex={0}
        role="region"
        aria-label="Purchase history table"
      >
        <table className="customer-table">
          <colgroup>
            {[120, 130, 110, 110, 110, 116].map((width, index) => (
              <col key={index} style={{ width }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th scope="col">Order ID</th>
              <th scope="col">Date</th>
              <th scope="col">Items</th>
              <th
                scope="col"
                aria-sort={
                  sort?.field === 'cents'
                    ? sort.direction === 1
                      ? 'ascending'
                      : 'descending'
                    : 'none'
                }
              >
                <button type="button" onClick={() => sortBy('cents')}>
                  Value <ArrowDownUp size={15} />
                </button>
              </th>
              <th
                scope="col"
                aria-sort={
                  sort?.field === 'payment'
                    ? sort.direction === 1
                      ? 'ascending'
                      : 'descending'
                    : 'none'
                }
              >
                <button type="button" onClick={() => sortBy('payment')}>
                  Payment <ArrowDownUp size={15} />
                </button>
              </th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((purchase) => (
              <tr key={purchase.id}>
                <td>
                  <strong>{purchase.id}</strong>
                </td>
                <td>{customerDate(purchase.date)}</td>
                <td>
                  {purchase.items} {purchase.items === 1 ? 'Item' : 'Items'}
                </td>
                <td className="customer-mono">{money(purchase.cents)}</td>
                <td>
                  <span
                    className="customer-tag"
                    data-tone={
                      purchase.payment === 'Paid' ? 'positive' : 'warning'
                    }
                  >
                    {purchase.payment}
                  </span>
                </td>
                <td>
                  <span
                    className="customer-tag"
                    data-tone={
                      purchase.status === 'Returned' ? 'negative' : 'positive'
                    }
                  >
                    {purchase.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!visible.length && (
          <div className="customer-empty">
            No purchases match this sample view.
          </div>
        )}
      </div>
      <CustomerPagination
        total={purchases.length}
        page={current}
        size={size}
        label="Purchase history"
        onPage={setPage}
        onSize={(value) => {
          setSize(value);
          setPage(1);
        }}
        summary={
          <>
            Total returns: <strong>{reference ? '342' : '—'}</strong>
          </>
        }
      />
      {filterOpen && (
        <CustomerPopover
          anchor={anchor}
          title="Purchase filters"
          width={300}
          onClose={close}
        >
          <div className="customer-purchase-filter">
            <label>
              Payment or status
              <select
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">All purchases</option>
                {['Paid', 'Pending', 'Delivered', 'Returned'].map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
            <CustomerButton onClick={close}>Apply</CustomerButton>
          </div>
        </CustomerPopover>
      )}
    </section>
  );
}
