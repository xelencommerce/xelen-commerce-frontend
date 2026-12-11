import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Download, ListFilter, Plus, Search, X } from 'lucide-react';
import { useAuth } from '@/features/auth';
import { Modal } from '@/components/common/Modal';
import { AdminShell } from '../components/AdminShell';
import { DashboardHeader } from '../components/dashboard/DashboardHeader';
import { DashboardCard } from '../components/dashboard/DashboardPrimitives';
import {
  MerchantListButton,
  MerchantListPagination,
} from '../components/merchants/MerchantListControls';
import { MerchantListTable } from '../components/merchants/MerchantListTable';
import { MerchantListFilters } from '../components/merchants/MerchantListFilters';
import {
  referenceMerchants,
  MERCHANT_REFERENCE_TODAY,
} from '../data/merchant-list';
import {
  downloadMerchants,
  filterMerchantList,
  readMerchantFilters,
  serializeMerchantFilters,
} from '../lib/merchant-list';
import { displayDate, presetRange, validRange } from '../lib/dashboard-dates';
import type { DatePreset } from '../types/dashboard';
import type { MerchantListItem, MerchantSort } from '../types/merchant-list';
import '../styles/merchant-list.css';

function MerchantListWorkspace() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [flags, setFlags] = useState<Set<string>>(() => new Set());
  const [flagTargets, setFlagTargets] = useState<MerchantListItem[] | null>(
    null,
  );
  const [notice, setNotice] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  const closeFilters = useCallback(() => setFiltersOpen(false), []);
  const closeFlag = useCallback(() => setFlagTargets(null), []);
  const query = params.get('q') ?? '';
  const filters = readMerchantFilters(params);
  const sortKey = params.get('sort');
  const sort: MerchantSort | null =
    sortKey === 'name' || sortKey === 'risk' || sortKey === 'joinedAt'
      ? {
          key: sortKey,
          direction: params.get('direction') === 'desc' ? 'desc' : 'asc',
        }
      : null;
  const filtered = filterMerchantList(referenceMerchants, filters, query, sort);
  const size = [10, 25, 50].includes(Number(params.get('size')))
    ? Number(params.get('size'))
    : 10;
  const page = Math.min(
    Math.max(1, Math.floor(Number(params.get('page')) || 1)),
    Math.max(1, Math.ceil(filtered.length / size)),
  );
  const visible = filtered.slice((page - 1) * size, page * size);
  const period = params.get('period');
  const candidate = {
    start: params.get('from') ?? '',
    end: params.get('to') ?? '',
  };
  const preset: DatePreset =
    period === 'weekly' || period === 'monthly'
      ? period
      : period === 'custom' && validRange(candidate)
        ? 'custom'
        : 'today';
  const range =
    preset === 'custom'
      ? candidate
      : presetRange(preset, MERCHANT_REFERENCE_TODAY);
  useEffect(() => {
    const previous = document.title;
    document.title = 'Merchant Management | Xelen Commerce';
    return () => {
      document.title = previous;
    };
  }, []);
  function change(values: Record<string, string | null>) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(values)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    if (!('page' in values)) next.delete('page');
    setParams(next);
  }
  function select(id: string, value: boolean) {
    setSelected((current) => {
      const next = new Set(current);
      if (value) next.add(id);
      else next.delete(id);
      return next;
    });
  }
  function selectPage(value: boolean) {
    setSelected((current) => {
      const next = new Set(current);
      for (const item of visible) {
        if (value) next.add(item.id);
        else next.delete(item.id);
      }
      return next;
    });
  }
  function exportRows(rows: MerchantListItem[]) {
    downloadMerchants(rows);
    setNotice(
      `${rows.length.toLocaleString('en-US')} sample merchant records exported as CSV. No live account data was accessed.`,
    );
  }
  const selectedRows = referenceMerchants.filter((item) =>
    selected.has(item.id),
  );
  const chip = (
    key: string,
    label: string,
    clear: Record<string, string | null> = { [key]: null },
  ) => (
    <button
      key={key}
      type="button"
      className="aml-chip"
      aria-label={`Remove ${label} filter`}
      onClick={() => change(clear)}
    >
      {label}
      <X size={16} aria-hidden />
    </button>
  );
  const chips = [
    filters.statuses !== null
      ? chip('status', `Verification status (${filters.statuses.length})`)
      : null,
    filters.plans !== null
      ? chip('plan', `Subscription plan (${filters.plans.length})`)
      : null,
    filters.channels !== null
      ? chip('channels', `Connected channels (${filters.channels.length})`)
      : null,
    filters.maxRisk !== null
      ? chip('risk', `Risk ≤ ${filters.maxRisk.toFixed(1)}`)
      : null,
    filters.start
      ? chip(
          'joinedFrom',
          `${displayDate(filters.start)} – ${displayDate(filters.end)}`,
          { joinedFrom: null, joinedTo: null },
        )
      : null,
  ].filter(Boolean);
  return (
    <AdminShell className="admin-merchant-list">
      {({ mobileOpen, onMenu, onUnavailable, onDetails }) => (
        <>
          <DashboardHeader
            title="Merchant Management"
            greeting="Review, verify and manage every merchant on the platform."
            sample
            navigationOpen={mobileOpen}
            onMenu={onMenu}
            onNotifications={() => onUnavailable('Notifications')}
            today={MERCHANT_REFERENCE_TODAY}
            preset={preset}
            range={range}
            onRangeChange={(next, period) =>
              change({
                period,
                from: period === 'custom' ? next.start : null,
                to: period === 'custom' ? next.end : null,
              })
            }
          />
          {notice && (
            <p className="aml-notice" role="status">
              {notice}
              <button
                type="button"
                className="aml-icon-button"
                aria-label="Dismiss merchant notification"
                onClick={() => setNotice('')}
              >
                <X size={18} />
              </button>
            </p>
          )}
          <DashboardCard className="aml-card">
            <header className="aml-card-heading">
              <div>
                <h2>All Merchants</h2>
                <p>
                  {filtered.length !== referenceMerchants.length ? (
                    <>
                      <strong>{filtered.length.toLocaleString('en-US')}</strong>{' '}
                      of{' '}
                    </>
                  ) : null}
                  {referenceMerchants.length.toLocaleString('en-US')} total
                  merchants
                </p>
              </div>
              <div>
                <MerchantListButton
                  disabled={!filtered.length}
                  onClick={() => exportRows(filtered)}
                >
                  <Download size={24} />
                  Export
                </MerchantListButton>
                <MerchantListButton
                  variant="primary"
                  onClick={() =>
                    onDetails(
                      'Add Merchant',
                      'Merchant creation is not available yet. No invitation or account has been created.',
                    )
                  }
                >
                  <Plus size={24} />
                  Add Merchant
                </MerchantListButton>
              </div>
            </header>
            <div className="aml-toolbar">
              <div className="aml-selection">
                <span>{selected.size} selected</span>
                <MerchantListButton
                  disabled={!selected.size}
                  onClick={() => exportRows(selectedRows)}
                >
                  Export Selected
                </MerchantListButton>
                <MerchantListButton
                  disabled={!selected.size}
                  onClick={() => setFlagTargets(selectedRows)}
                >
                  Flag for Review
                </MerchantListButton>
              </div>
              <div className="aml-tools">
                <label className="aml-search">
                  <Search size={21} aria-hidden />
                  <input
                    type="search"
                    aria-label="Search merchants"
                    placeholder="Search merchants..."
                    value={query}
                    onChange={(event) =>
                      change({ q: event.target.value || null })
                    }
                  />
                </label>
                <MerchantListButton
                  ref={anchor}
                  aria-haspopup="dialog"
                  aria-expanded={filtersOpen}
                  className={filtersOpen ? 'aml-filter-active' : ''}
                  onClick={() => setFiltersOpen((value) => !value)}
                >
                  <ListFilter size={24} />
                  Filters
                </MerchantListButton>
              </div>
            </div>
            {chips.length > 0 && (
              <div
                className="aml-filter-chips"
                aria-label="Applied merchant filters"
              >
                {chips}
              </div>
            )}
            <MerchantListTable
              merchants={visible}
              selected={selected}
              onSelect={select}
              onSelectPage={selectPage}
              sort={sort}
              onSort={(key) =>
                change({
                  sort: key,
                  direction:
                    sort?.key === key && sort.direction === 'asc'
                      ? 'desc'
                      : 'asc',
                })
              }
              flags={flags}
              onView={(item) =>
                void navigate(
                  `/admin/merchants/${encodeURIComponent(item.id)}${params.get('sidebar') === 'collapsed' ? '?sidebar=collapsed' : ''}`,
                  {
                    state: {
                      merchantListSearch: params.size
                        ? `?${params.toString()}`
                        : '',
                    },
                  },
                )
              }
              onExport={exportRows}
              onFlag={setFlagTargets}
            />
            {!filtered.length && (
              <div className="aml-empty">
                <h3>No merchants found</h3>
                <p>Try another search or clear your filters.</p>
                <MerchantListButton
                  onClick={() =>
                    change({
                      q: null,
                      status: null,
                      plan: null,
                      channels: null,
                      risk: null,
                      joinedFrom: null,
                      joinedTo: null,
                    })
                  }
                >
                  Clear search and filters
                </MerchantListButton>
              </div>
            )}
            <MerchantListPagination
              total={filtered.length}
              page={page}
              size={size}
              onPage={(value) => change({ page: String(value) })}
              onSize={(value) => change({ size: String(value) })}
            />
          </DashboardCard>
          {filtersOpen && (
            <MerchantListFilters
              anchor={anchor}
              value={filters}
              onClose={closeFilters}
              onApply={(value) => {
                change(serializeMerchantFilters(value));
                closeFilters();
              }}
            />
          )}
          {flagTargets && (
            <Modal
              title="Flag for Review"
              onClose={closeFlag}
              className="aml-confirm"
            >
              <p>
                Flag {flagTargets.length} sample{' '}
                {flagTargets.length === 1 ? 'merchant' : 'merchants'} for review
                in this view?
              </p>
              <p className="aml-confirm-note">
                This is a local sample action. No real merchant, verification
                status or risk record will change.
              </p>
              <footer>
                <MerchantListButton onClick={closeFlag}>
                  Cancel
                </MerchantListButton>
                <MerchantListButton
                  variant="primary"
                  onClick={() => {
                    setFlags(
                      (current) =>
                        new Set([
                          ...current,
                          ...flagTargets.map((item) => item.id),
                        ]),
                    );
                    setNotice(
                      `${flagTargets.length} sample ${flagTargets.length === 1 ? 'merchant flagged' : 'merchants flagged'} for review. No live account was changed.`,
                    );
                    closeFlag();
                  }}
                >
                  Flag for Review
                </MerchantListButton>
              </footer>
            </Modal>
          )}
        </>
      )}
    </AdminShell>
  );
}
export function MerchantListPage() {
  const { user, snapshot } = useAuth();
  return <MerchantListWorkspace key={`${user!.id}:${snapshot.generation}`} />;
}
