import { useCallback, useRef, useState } from 'react';
import { ListFilter, Plus, Eye } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { Button } from '@/components/ui/Button';
import { AnchoredPopover } from '@/components/common/AnchoredPopover';
import type { AdminShellActions } from '../AdminShell';
import { StoreHeader } from '../products/StoreHeader';
import { StoreBadge } from '../products/StoreBadge';
import { PaymentKpis } from '../payments/PaymentKpis';
import {
  PaymentListPanel,
  PaymentEmptyState,
} from '../payments/PaymentListPanel';
import { PaymentDataTable } from '../payments/PaymentDataTable';
import { PaymentSelect } from '../payments/PaymentControls';
import { PaymentRowMenu } from '../payments/PaymentRowMenu';
import {
  subscriptionPlans,
  subscriptionKpis,
  type SubscriptionPlanSample,
} from '../../data/subscriptions';
import { paymentMoney } from '../../lib/payments';
import { storeDate } from '../../lib/products-store';
export function SubscriptionsWorkspace({
  actions,
}: {
  actions: AdminShellActions;
}) {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const status = ['Active', 'Inactive'].includes(params.get('status') ?? '')
    ? params.get('status')!
    : '';
  const key = params.get('sort');
  const sort = ['name', 'cents', 'updated'].includes(key ?? '')
    ? (key as 'name' | 'cents' | 'updated')
    : null;
  const direction = params.get('direction') === 'desc' ? 'desc' : 'asc';
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), [setOpen]);
  const anchor = useRef<HTMLButtonElement>(null);
  const [draft, setDraft] = useState(status);
  const change = (values: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next);
  };
  const rows = subscriptionPlans.filter(
    (p) =>
      p.name.toLowerCase().includes(query.trim().toLowerCase()) &&
      (!status || p.status === status),
  );
  if (sort)
    rows.sort((a, b) => {
      const left = a[sort],
        right = b[sort];
      return (
        (typeof left === 'number' && typeof right === 'number'
          ? left - right
          : String(left).localeCompare(String(right))) *
        (direction === 'desc' ? -1 : 1)
      );
    });
  const view = (plan: SubscriptionPlanSample) =>
    actions.onDetails(
      plan.name + ' · sample plan',
      `${paymentMoney(plan.cents)} per month · ${plan.billing} · ${plan.features} of 17 features · ${plan.merchants} assigned merchants · ${plan.status}. Feature-level definitions, plan editing and billing integration are not supplied in this reference.`,
    );
  return (
    <>
      <StoreHeader
        title="Subscription Management"
        description="Configure subscription plans, pricing, terms and the features each merchant can access."
        merchant={false}
        actions={actions}
      >
        <Button
          variant="secondary"
          className="ap-button ps-export"
          onClick={() => actions.onUnavailable('Feature Configuration')}
        >
          Feature Configuration
        </Button>
        <Button
          className="ap-button ap-primary ps-adjust-button"
          onClick={() => actions.onUnavailable('Create Plan')}
        >
          <Plus size={22} />
          Create Plan
        </Button>
      </StoreHeader>
      <PaymentKpis items={subscriptionKpis} />
      <PaymentListPanel
        title="All Plans"
        noun="subscription plans"
        label="Subscription plans"
        total={subscriptionPlans.length}
        showTotalLabel={false}
        filtered={rows.length}
        query={query}
        onSearch={(q) => change({ q: q || null })}
        searchPlaceholder="Search by plan name..."
        page={1}
        size={
          Number(params.get('size')) === 25
            ? 25
            : Number(params.get('size')) === 50
              ? 50
              : 10
        }
        onPage={() => {}}
        onSize={(size) => change({ size: String(size) })}
        tools={
          <Button
            ref={anchor}
            className="ap-button"
            variant="secondary"
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => {
              setDraft(status);
              setOpen((v) => !v);
            }}
          >
            <ListFilter size={20} />
            Filters
          </Button>
        }
        chips={
          status ? (
            <div className="ap-filter-chips">
              <button
                type="button"
                aria-label="Remove plan status filter"
                onClick={() => change({ status: null })}
              >
                Status: {status} ×
              </button>
            </div>
          ) : null
        }
      >
        {rows.length ? (
          <PaymentDataTable<
            SubscriptionPlanSample,
            'name' | 'cents' | 'updated'
          >
            rows={rows}
            label="Subscription plans table"
            className="ps-table"
            sort={sort ? { key: sort, direction } : null}
            onSort={(key) =>
              change({
                sort: key,
                direction: sort === key && direction === 'asc' ? 'desc' : 'asc',
              })
            }
            columns={[
              {
                label: 'Plan name',
                sort: 'name',
                render: (p) => (
                  <button
                    type="button"
                    className="ps-text-button"
                    onClick={() => view(p)}
                  >
                    {p.name}
                  </button>
                ),
              },
              {
                label: 'Monthly price',
                width: 130,
                sort: 'cents',
                mono: true,
                render: (p) => paymentMoney(p.cents),
              },
              { label: 'Billing period', width: 150, render: (p) => p.billing },
              {
                label: 'Assigned merchants',
                width: 150,
                mono: true,
                render: (p) => p.merchants,
              },
              {
                label: 'Included features',
                width: 140,
                render: (p) => p.features + ' of 17',
              },
              {
                label: 'Status',
                width: 110,
                render: (p) => <StoreBadge status={p.status} />,
              },
              {
                label: 'Last updated',
                width: 140,
                sort: 'updated',
                render: (p) => storeDate(p.updated),
              },
            ]}
            actions={(p) => (
              <PaymentRowMenu
                id={p.id}
                options={[
                  { action: 'view', label: 'View plan details', icon: Eye },
                ]}
                onAction={() => view(p)}
              />
            )}
          />
        ) : (
          <PaymentEmptyState
            noun="plans"
            onClear={() => change({ q: null, status: null })}
          />
        )}
        {open && (
          <AnchoredPopover
            anchor={anchor}
            title="Filters"
            width={400}
            className="ap-popover ap-filters"
            closeButtonClassName="ap-icon-button"
            onClose={close}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                change({ status: draft || null });
                close();
              }}
            >
              <div className="ap-filter-fields">
                <div className="ap-field">
                  <span>Status</span>
                  <PaymentSelect
                    label="Plan status filter"
                    options={['Active', 'Inactive'].map((value) => ({
                      value,
                      label: value,
                    }))}
                    selected={draft ? [draft] : []}
                    multiple={false}
                    placeholder="All statuses"
                    onChange={(values) => setDraft(values[0] ?? '')}
                  />
                  <Button
                    variant="secondary"
                    className="ap-button"
                    onClick={() => setDraft('')}
                  >
                    All statuses
                  </Button>
                </div>
              </div>
              <footer>
                <Button
                  variant="secondary"
                  className="ap-button"
                  onClick={close}
                >
                  Cancel
                </Button>
                <Button type="submit" className="ap-button ap-primary">
                  Apply
                </Button>
              </footer>
            </form>
          </AnchoredPopover>
        )}
      </PaymentListPanel>
    </>
  );
}
