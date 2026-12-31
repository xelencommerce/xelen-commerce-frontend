import { ArrowLeft, Copy, Pencil, Check, X } from 'lucide-react';
import { Link } from 'react-router';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { RecordsTable } from '@/components/common/RecordsTable';
import { assignments } from '../../data/plan-merchants';
import type { Plan } from '../../hooks/use-plans';
import { featureGroups, planPrice } from '../../lib/plans';
import { storeDate } from '../../lib/products-store';
export function PlanDetails({
  plan,
  back,
  open,
}: {
  plan: Plan;
  back: () => void;
  open: (mode: string) => void;
}) {
  const info = [
    ['Plan name', plan.name],
    ['Plan identifier', plan.id === 'pro' ? 'plan_pro_monthly' : plan.id],
    ['Status', plan.status],
    [
      'Current price',
      planPrice(plan) + (plan.billing === 'Annual' ? ' / year' : ' / month'),
    ],
    ['Currency', plan.currency],
    ['Billing period', plan.billing],
    ['Trial period', plan.trial ? plan.trial + ' days' : 'Not offered'],
    ['Minimum commitment', plan.minimum],
    ['Cancellation notice', plan.notice],
    ['Terms and conditions', plan.terms || 'None'],
    ...(plan.id === 'pro' ? [['Created', 'Mar 14, 2027 · Super Admin']] : []),
    ['Last updated', storeDate(plan.updated)],
  ];
  return (
    <div className="ws-page plan-page">
      <header className="plan-head">
        <button className="ws-link" onClick={back}>
          <ArrowLeft />
          Back to Subscription Management
        </button>
        <div className="ws-heading">
          <div>
            <h1>
              {plan.name}{' '}
              <StatusBadge
                tone={plan.status === 'Active' ? 'positive' : 'neutral'}
              >
                {plan.status}
              </StatusBadge>
            </h1>
            <p>Plan details, feature entitlements and assigned merchants.</p>
          </div>
          <button className="ws-btn" onClick={() => open('duplicate')}>
            <Copy size={20} />
            Duplicate
          </button>
          <button className="ws-btn primary" onClick={() => open('edit')}>
            <Pencil size={20} />
            Edit Plan
          </button>
        </div>
      </header>
      <div className="ws-grid">
        <div className="plan-stack">
          <section className="ws-card ws-form">
            <h2>Plan Information</h2>
            <dl className="ws-pairs">
              {info.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="ws-card ws-form">
            <h2>Feature Entitlements</h2>
            <small>
              Entitlements are defined on the plan and apply to every assigned
              merchant.
            </small>
            {plan.enabled ? (
              [true, false].map((included) => (
                <div key={String(included)} className="plan-group">
                  <header>
                    <strong>
                      {included
                        ? 'Included in plan (' + plan.features
                        : 'Not included (' + (17 - plan.features)}
                      )
                    </strong>
                  </header>
                  {featureGroups.map(({ group, features }) => {
                    const matches = features.filter(
                      (f) => plan.enabled?.includes(f.label) === included,
                    );
                    return (
                      matches.length > 0 && (
                        <div key={group}>
                          <h3 className="plan-section">{group}</h3>
                          {matches.map((f) => (
                            <p key={f.label} className="plan-line">
                              {included ? (
                                <Check color="#2e9b5a" size={20} />
                              ) : (
                                <X color="#d93a3a" size={20} />
                              )}
                              {f.label}
                            </p>
                          ))}
                        </div>
                      )
                    );
                  })}
                </div>
              ))
            ) : (
              <p>{plan.features} of 17 features included</p>
            )}
          </section>
        </div>
        <aside className="ws-card ws-form plan-aside">
          <h2>Merchant Assignment</h2>
          <strong className="plan-count">{plan.merchants}</strong>
          <p>merchants assigned to this plan</p>
          {plan.id === 'pro' && (
            <dl className="ws-pairs">
              {[
                ['Active', '271'],
                ['Pending', '9'],
                ['Inactive', '6'],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          )}
          <Link
            className="ws-btn"
            to={
              ['Basic', 'Pro', 'Premium'].includes(plan.name)
                ? '/admin/merchants?plan=' + encodeURIComponent(plan.name)
                : '/admin/merchants'
            }
          >
            View in Merchant Management
          </Link>
        </aside>
      </div>
      {plan.id === 'pro' && (
        <RecordsTable
          title="Assigned Merchants"
          description={plan.merchants + ' merchants on this plan'}
          columns={assignments[0]!}
          rows={assignments.slice(1)}
          placeholder="Search merchants..."
          actions={(r) => (
            <Link
              className="ws-link"
              to={'/admin/merchants/' + r[1]!.replace('MRC-', 'REF-MERCHANT-')}
            >
              View
            </Link>
          )}
        />
      )}
    </div>
  );
}
