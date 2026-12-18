import { useCallback, useRef, useState } from 'react';
import { ListFilter } from 'lucide-react';
import { useNavigate, useOutletContext } from 'react-router';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/ui/Button';
import type { AdminShellActions } from '../AdminShell';
import {
  PaymentListPanel,
  PaymentEmptyState,
} from '../payments/PaymentListPanel';
import { PaymentKpis } from '../payments/PaymentKpis';
import { StoreHeader } from './StoreHeader';
import { StoreFilters, StoreFilterChips } from './StoreFilters';
import { StoreTable } from './StoreTable';
import { StoreBadge } from './StoreBadge';
import { StoreFacts } from './StorePrimitives';
import { StoreNotice } from './StoreNotice';
import {
  storeSectionLabels,
  inventoryKpis,
  orderKpis,
  returnKpis,
} from '../../data/products-store';
import { storeTableConfig } from '../../data/store-tables';
import { useStoreQuery } from '../../hooks/use-store-query';
import {
  filterStoreRows,
  storeFilterParams,
  emptyStoreFilters,
  customerReadView,
  storeDate,
} from '../../lib/products-store';
import { useStore } from '../../lib/store-context';
import type { StoreRow, StoreSection } from '../../types/products-store';
export function StoreListWorkspace({
  section,
}: {
  section: Exclude<StoreSection, 'customers'>;
}) {
  const state = useStoreQuery(section);
  const { remove } = useStore();
  const { onDetails } = useOutletContext<AdminShellActions>();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const anchor = useRef<HTMLButtonElement>(null);
  const [deleting, setDeleting] = useState<StoreRow | null>(null);
  const cancelDelete = useCallback(() => setDeleting(null), []);
  const [returnRow, setReturnRow] = useState<StoreRow | null>(null);
  const closeReturn = useCallback(() => setReturnRow(null), []);
  const filtered = filterStoreRows(
    state.rows,
    state.query,
    state.filters,
    state.sort,
  );
  const page = state.pageFor(filtered.length);
  const config = storeTableConfig[section];
  const view = (row: StoreRow) => {
    if (section === 'returns') {
      setReturnRow(row);
      return;
    }
    const path = section === 'catalogue' ? 'products' : section;
    const next = new URLSearchParams(state.params);
    next.set('tab', section);
    void navigate(
      '/admin/products-store/' +
        path +
        '/' +
        encodeURIComponent(row.id) +
        '?' +
        next.toString(),
    );
  };
  const kpis =
    section === 'inventory'
      ? inventoryKpis
      : section === 'orders'
        ? orderKpis
        : section === 'returns'
          ? returnKpis
          : null;
  return (
    <>
      <StoreHeader subtitle={section === 'catalogue'} />
      <nav className="ap-tabs ps-tabs" aria-label="Products and store sections">
        {Object.entries(storeSectionLabels).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-current={key === section ? 'page' : undefined}
            onClick={() => {
              if (key === 'customers') {
                void navigate(customerReadView);
                return;
              }
              const next = new URLSearchParams();
              next.set('tab', key);
              for (const name of ['store', 'sidebar'])
                if (state.params.get(name))
                  next.set(name, state.params.get(name)!);
              void navigate('/admin/products-store?' + next.toString());
            }}
          >
            {label}
          </button>
        ))}
      </nav>
      <StoreNotice />
      {kpis && <PaymentKpis items={kpis} />}
      <PaymentListPanel
        title={config.title}
        noun={config.noun}
        label={config.title}
        total={state.rows.length}
        filtered={filtered.length}
        query={state.query}
        searchPlaceholder={
          'Search ' + (section === 'catalogue' ? 'products' : section) + '...'
        }
        onSearch={(value) => state.change({ q: value || null })}
        page={page}
        size={state.size}
        onPage={(page) => state.change({ page: String(page) })}
        onSize={(size) => state.change({ size: String(size) })}
        tools={
          <Button
            ref={anchor}
            variant="secondary"
            className="ap-button"
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            <ListFilter size={20} />
            Filters
          </Button>
        }
        chips={
          <StoreFilterChips
            section={section}
            rows={state.rows}
            value={state.filters}
            onChange={(value) => state.change(storeFilterParams(value))}
          />
        }
      >
        {filtered.length ? (
          <StoreTable
            section={section}
            rows={filtered.slice((page - 1) * state.size, page * state.size)}
            sort={state.sort}
            onSort={(key) =>
              state.change({
                sort: key,
                direction:
                  state.sort?.key === key && state.sort.direction === 'asc'
                    ? 'desc'
                    : 'asc',
              })
            }
            onView={view}
            onDelete={(row) =>
              section === 'inventory' ? view(row) : setDeleting(row)
            }
            onShare={(link) =>
              onDetails(
                'Sample share link',
                link +
                  ' is a design reference. No live public storefront is connected yet.',
              )
            }
          />
        ) : (
          <PaymentEmptyState
            noun={config.noun}
            onClear={() =>
              state.change({
                ...storeFilterParams(emptyStoreFilters()),
                q: null,
              })
            }
          />
        )}
        {open && (
          <StoreFilters
            section={section}
            rows={state.rows}
            value={state.filters}
            anchor={anchor}
            onClose={close}
            onApply={(value) => {
              state.change(storeFilterParams(value));
              close();
            }}
          />
        )}
      </PaymentListPanel>
      {deleting && (
        <Modal
          title="Remove sample record?"
          description="This removes only the current local sample row. No product, order, return or database record is deleted."
          className="ap-refund-modal ap-delete-modal"
          onClose={cancelDelete}
        >
          <p>
            {deleting.id} · {deleting.title}
          </p>
          <footer>
            <Button
              className="ap-button"
              variant="secondary"
              onClick={cancelDelete}
            >
              Cancel
            </Button>
            <Button
              className="ap-button ap-primary"
              onClick={() => {
                remove(deleting);
                cancelDelete();
              }}
            >
              Remove sample
            </Button>
          </footer>
        </Modal>
      )}
      {returnRow && (
        <Modal
          title={'Return ' + returnRow.id}
          description="Only supplied return-request fields are available. No refund or return processing is connected."
          onClose={closeReturn}
          className="ap-refund-modal"
        >
          <StoreFacts
            rows={[
              ['Order ID', returnRow.orderId ?? 'Not supplied'],
              ['Customer', returnRow.customer ?? '—'],
              ['Item', returnRow.title],
              ['Reason', returnRow.reason ?? '—'],
              ['Status', <StoreBadge status={returnRow.status} />],
              ['Request date', storeDate(returnRow.date)],
            ]}
          />
          <footer>
            <Button className="ap-button" onClick={closeReturn}>
              Close
            </Button>
          </footer>
        </Modal>
      )}
    </>
  );
}
