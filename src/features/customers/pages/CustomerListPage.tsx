import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ArrowDownUp, ListFilter, Search, UsersRound, X } from 'lucide-react';
import { useCustomers } from '../lib/customer-context';
import { useCustomerWorkspace } from '../lib/use-customer-workspace';
import {
  customerDate,
  emptyFilters,
  filterCustomers,
  money,
  readFilters,
} from '../lib/customer-data';
import { segmentNames } from '../data/customer-fixtures';
import {
  CustomerButton,
  CustomerCheck,
  CustomerHeader,
  CustomerPagination,
} from '../components/CustomerUi';
import { CustomerFilters } from '../components/CustomerFilters';
import { CustomerSegments } from '../components/CustomerSegments';
import { CustomerExport } from '../components/CustomerExport';
import { CustomerRowActions } from '../components/CustomerRowActions';
import { ApplyCustomerTag } from '../components/ApplyCustomerTag';
import { CustomerTableViewport } from '../components/CustomerTableViewport';
import type { Customer, CustomerFilters as Filters } from '../types/customer';
type SortKey = 'lastPurchase' | 'orders' | 'spendCents' | 'name';
export function CustomerListPage() {
  const { customers, segments, selected, setSelected } = useCustomers();
  const { onMenu, onAction, readOnly, basePath } = useCustomerWorkspace();
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params),
    query = params.get('q') ?? '';
  const filterAnchor = useRef<HTMLButtonElement>(null),
    segmentAnchor = useRef<HTMLButtonElement>(null);
  const [panel, setPanel] = useState<'filters' | 'segments' | null>(null),
    [exportIds, setExportIds] = useState<string[] | null>(null),
    [tagIds, setTagIds] = useState<string[] | null>(null),
    [notice, setNotice] = useState('');
  const closePanel = useCallback(() => setPanel(null), [setPanel]),
    closeExport = useCallback(() => setExportIds(null), [setExportIds]),
    closeTag = useCallback(() => setTagIds(null), [setTagIds]);
  const [sort, setSort] = useState<{ key: SortKey; direction: number } | null>(
    null,
  );
  useEffect(() => {
    document.title = 'Customer Management | Xelen Commerce';
  }, []);
  const showSelected = params.get('selected') === 'true';
  const filtered = filterCustomers(
    customers,
    query,
    filters,
    showSelected ? selected : undefined,
  );
  const ordered = sort
    ? [...filtered].sort((a, b) =>
        typeof a[sort.key] === 'number'
          ? ((a[sort.key] as number) - (b[sort.key] as number)) * sort.direction
          : String(a[sort.key]).localeCompare(String(b[sort.key])) *
            sort.direction,
      )
    : filtered;
  const size = [10, 25, 50].includes(Number(params.get('size')))
    ? Number(params.get('size'))
    : 10;
  const candidate = Number(params.get('page')) || 1;
  const page = Math.min(
    Math.max(1, Math.floor(candidate)),
    Math.max(1, Math.ceil(ordered.length / size)),
  );
  const visible = ordered.slice((page - 1) * size, page * size);
  const visibleSelected = visible.filter((customer) =>
    selected.has(customer.id),
  ).length;
  const allVisible = visible.length > 0 && visibleSelected === visible.length;
  const locations = useMemo(
    () => [...new Set(customers.map((customer) => customer.location))],
    [customers],
  );
  const names = [
    ...new Set([
      ...segmentNames,
      ...segments.map((segment) => segment.name).filter(Boolean),
    ]),
  ];
  function change(values: Record<string, string>) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (!('page' in values)) next.delete('page');
    setParams(next);
  }
  function applyFilters(next: Filters) {
    change(next);
    closePanel();
  }
  function toggle(id: string, value: boolean) {
    const next = new Set(selected);
    if (value) next.add(id);
    else next.delete(id);
    setSelected(next);
  }
  function sortBy(key: SortKey) {
    setSort((current) => ({
      key,
      direction: current?.key === key ? -current.direction : 1,
    }));
    change({ page: '1' });
  }
  const active = Object.entries(filters).filter(([, value]) => Boolean(value));
  const from = `${basePath}${params.size ? '?' + params.toString() : ''}`;
  const exportCustomers: Customer[] = exportIds
    ? customers.filter((customer) => exportIds.includes(customer.id))
    : [];
  return (
    <>
      <CustomerHeader
        title="Customer Management"
        onMenu={onMenu}
        onNotifications={() => onAction('Notifications')}
      />
      {notice && (
        <p className="customer-notice" role="status">
          {notice}
        </p>
      )}
      <section className="customer-list-card" aria-label="All Customers">
        <header className="customer-list-heading">
          <div>
            <h2>All Customers</h2>
            <p>{customers.length.toLocaleString('en-US')} total customers</p>
          </div>
          <div>
            <CustomerButton
              disabled={readOnly}
              onClick={() =>
                setExportIds(filtered.map((customer) => customer.id))
              }
            >
              Export
            </CustomerButton>
            <CustomerButton
              variant="primary"
              disabled={readOnly}
              onClick={() =>
                onAction(
                  'Add Customer',
                  'Customer creation is not available yet. You are viewing sample customers; no customer has been added.',
                )
              }
            >
              Add Customer
            </CustomerButton>
          </div>
        </header>
        <div className="customer-toolbar">
          <div className="customer-selection">
            <span>
              {selected.size} selected
              {selected.size > visibleSelected
                ? ` · ${visibleSelected} visible`
                : ''}
            </span>
            <CustomerButton
              disabled={!selected.size}
              onClick={() => setExportIds([...selected])}
            >
              Export Selected
            </CustomerButton>
            <CustomerButton
              disabled={!selected.size}
              onClick={() => setTagIds([...selected])}
            >
              Apply Segment Tag
            </CustomerButton>
          </div>
          <div className="customer-tools">
            <label className="customer-search">
              <Search size={21} />
              <input
                aria-label="Search customers"
                placeholder="Search customers..."
                value={query}
                onChange={(event) => change({ q: event.target.value })}
              />
            </label>
            <CustomerButton
              ref={filterAnchor}
              aria-expanded={panel === 'filters'}
              aria-haspopup="dialog"
              onClick={() =>
                setPanel((current) =>
                  current === 'filters' ? null : 'filters',
                )
              }
            >
              <ListFilter size={21} />
              Filters
            </CustomerButton>
            <CustomerButton
              ref={segmentAnchor}
              disabled={readOnly}
              aria-expanded={panel === 'segments'}
              aria-haspopup="dialog"
              onClick={() =>
                setPanel((current) =>
                  current === 'segments' ? null : 'segments',
                )
              }
            >
              <UsersRound size={21} />
              Segments
            </CustomerButton>
          </div>
        </div>
        {(active.length > 0 || showSelected) && (
          <div className="customer-filter-chips">
            <label>
              <CustomerCheck
                label="Show Selected"
                checked={showSelected}
                onChange={(value) => change({ selected: value ? 'true' : '' })}
              />
              Show Selected
            </label>
            {active.map(([key, value]) => (
              <button
                key={key}
                type="button"
                onClick={() => change({ [key]: '' })}
                aria-label={`Remove ${key} filter`}
              >
                {key === 'location' || key === 'segment'
                  ? value
                  : `${({ minOrders: 'Frequency from', maxOrders: 'Frequency to', minSpend: 'Spend from', maxSpend: 'Spend to', from: 'From', to: 'To' } as Record<string, string>)[key]}: ${value}`}
                <X size={16} />
              </button>
            ))}
            {active.length > 0 && (
              <button
                type="button"
                onClick={() => change({ ...emptyFilters, selected: '' })}
              >
                Clear filters
              </button>
            )}
          </div>
        )}
        <CustomerTableViewport>
          <table className="customer-table">
            <colgroup>
              {[48, 150, 188, 132, 124, 150, 120, 124, 88, 96, 74].map(
                (width, index) => (
                  <col key={index} style={{ width }} />
                ),
              )}
            </colgroup>
            <thead>
              <tr>
                <th>
                  <CustomerCheck
                    label="Select all customers on this page"
                    disabled={readOnly}
                    checked={allVisible}
                    mixed={visibleSelected > 0 && !allVisible}
                    onChange={(value) => {
                      const next = new Set(selected);
                      for (const customer of visible) {
                        if (value) next.add(customer.id);
                        else next.delete(customer.id);
                      }
                      setSelected(next);
                    }}
                  />
                </th>
                <th
                  scope="col"
                  aria-sort={
                    sort?.key === 'name'
                      ? sort.direction === 1
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                >
                  <button type="button" onClick={() => sortBy('name')}>
                    Name
                  </button>
                </th>
                <th scope="col">Email</th>
                <th scope="col">Phone</th>
                <th scope="col">Location</th>
                <th scope="col">Assigned segment</th>
                <th scope="col">First purchase</th>
                <th
                  scope="col"
                  aria-sort={
                    sort?.key === 'lastPurchase'
                      ? sort.direction === 1
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                >
                  <button type="button" onClick={() => sortBy('lastPurchase')}>
                    Last purchase <ArrowDownUp size={15} />
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={
                    sort?.key === 'orders'
                      ? sort.direction === 1
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                >
                  <button type="button" onClick={() => sortBy('orders')}>
                    Orders <ArrowDownUp size={15} />
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={
                    sort?.key === 'spendCents'
                      ? sort.direction === 1
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                >
                  <button type="button" onClick={() => sortBy('spendCents')}>
                    Total spend
                  </button>
                </th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((customer) => (
                <tr key={customer.id}>
                  <td>
                    <CustomerCheck
                      label={`Select ${customer.name}`}
                      disabled={readOnly}
                      checked={selected.has(customer.id)}
                      onChange={(value) => toggle(customer.id, value)}
                    />
                  </td>
                  <td>
                    <Link
                      className="customer-name-link"
                      to={`${basePath}/${encodeURIComponent(customer.id)}`}
                      state={{ from }}
                    >
                      {customer.name}
                    </Link>
                  </td>
                  <td>{customer.email}</td>
                  <td>{customer.phone}</td>
                  <td>{customer.location}</td>
                  <td>
                    <span className="customer-tag">{customer.segments[0]}</span>
                  </td>
                  <td>{customerDate(customer.firstPurchase)}</td>
                  <td>{customerDate(customer.lastPurchase)}</td>
                  <td>{customer.orders}</td>
                  <td className="customer-mono">
                    {money(customer.spendCents)}
                  </td>
                  <td>
                    <CustomerRowActions
                      customer={customer}
                      from={from}
                      onExport={() => setExportIds([customer.id])}
                      onTag={() => setTagIds([customer.id])}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!visible.length && (
            <div className="customer-empty">
              <h3>No customers found</h3>
              <p>Try another search or clear your filters.</p>
              <CustomerButton
                onClick={() => change({ ...emptyFilters, q: '', selected: '' })}
              >
                Clear search and filters
              </CustomerButton>
            </div>
          )}
        </CustomerTableViewport>
        <CustomerPagination
          total={filtered.length}
          page={page}
          size={size}
          onPage={(value) => change({ page: String(value) })}
          onSize={(value) => change({ size: String(value) })}
        />
      </section>
      {panel === 'filters' && (
        <CustomerFilters
          anchor={filterAnchor}
          filters={filters}
          locations={locations}
          segments={names}
          onApply={applyFilters}
          onClose={closePanel}
        />
      )}{' '}
      {panel === 'segments' && (
        <CustomerSegments anchor={segmentAnchor} onClose={closePanel} />
      )}{' '}
      {exportIds && (
        <CustomerExport
          customers={exportCustomers}
          onClose={closeExport}
          onDone={setNotice}
        />
      )}{' '}
      {tagIds && (
        <ApplyCustomerTag ids={tagIds} onClose={closeTag} onDone={setNotice} />
      )}
    </>
  );
}
