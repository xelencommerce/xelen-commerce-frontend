import { Fragment, useState, useCallback } from 'react';
import { Check, Diamond, Minus, Plus, X } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { StatusBadge } from '@/components/ui/StatusBadge';
import storeMark from '@/assets/images/merchant/store-mark.png';
import { usePlans } from '../../hooks/use-plans';
import { featureGroups, planPrice } from '../../lib/plans';
import '../../styles/plans.css';
import '@/components/common/workspace.css';

export function ChangePlan({
  current,
  onChange,
}: {
  current: string;
  onChange: (name: string) => void;
}) {
  const { plans } = usePlans();
  const [selected, setSelected] = useState('');
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const plan = plans.find((p) => p.name === current);
  const proposed = plans.find((p) => p.id === selected);
  const comparing =
    proposed && proposed.id !== plan?.id && proposed.status === 'Active';
  const added =
    proposed?.enabled?.filter((f) => !plan?.enabled?.includes(f)) ?? [];
  const removed =
    plan?.enabled?.filter((f) => !proposed?.enabled?.includes(f)) ?? [];
  return (
    <div className="ws-page plan-page">
      <section className="ws-card ws-form">
        <div className="amp-identity">
          <img alt="" src={storeMark} />
          <div>
            <h2>
              Apex Retail Solutions{' '}
              <StatusBadge tone="positive">Active</StatusBadge>
            </h2>
            <small>Account ID: MRC-0001 · Retail</small>
          </div>
        </div>
        <div className="plan-overview">
          {[
            ['Current plan', current + ' Subscription'],
            ['Subscription status', 'Active'],
            ['Billing period', plan?.billing ?? 'Monthly'],
            ['Subscription start', '14 Mar 2027'],
            ['Next renewal', '14 Nov 2027'],
          ].map(([label, value], i) => (
            <div key={label}>
              <small>{label}</small>
              <strong>
                {!i && <Diamond size={18} />}
                {value}
              </strong>
            </div>
          ))}
        </div>
      </section>
      <div className="ws-grid plan-compare">
        <section className="ws-card ws-form plan-options">
          <h2>Select New Plan</h2>
          <small>Only active plans can be assigned.</small>
          {plans.map((p) => (
            <label key={p.id} className="plan-choice">
              <input
                name="plan-selection"
                type="radio"
                disabled={p.status !== 'Active' || plan?.id === p.id}
                checked={p.id === selected}
                onChange={() => setSelected(p.id)}
              />
              <span>
                {p.name}
                {p.id === plan?.id ? ' · Current' : ''}
                <small>
                  {p.status === 'Active'
                    ? p.features + ' features'
                    : 'Inactive — not available for assignment'}
                </small>
              </span>
              <code>
                {planPrice(p)}
                {p.billing === 'Annual' ? '/yr' : '/mo'}
              </code>
            </label>
          ))}
          <button
            className="ws-btn primary"
            disabled={!comparing}
            onClick={() => setOpen(true)}
          >
            Change Subscription
          </button>
        </section>
        <section className="ws-card ws-form">
          <div className="ws-heading">
            <div>
              <h2>Review Feature Differences</h2>
            </div>
            {comparing && (
              <StatusBadge>
                {current} → {proposed.name}
              </StatusBadge>
            )}
          </div>
          <small>Current plan vs. proposed plan</small>
          {!comparing ? (
            <p>Choose a new plan to compare features.</p>
          ) : !plan?.enabled || !proposed.enabled ? (
            <p>
              {current} ({plan?.features ?? '—'} features) → {proposed.name} (
              {proposed.features} features). Individual feature details are
              unavailable.
            </p>
          ) : (
            <>
              <div className="plan-pair">
                {[added, removed].map((items, i) => (
                  <div className="plan-difference" key={i}>
                    <strong>
                      Features {i ? 'removed' : 'added'} ({items.length})
                    </strong>
                    {items.map((label) => (
                      <p key={label}>
                        {i ? (
                          <Minus color="#d93a3a" size={20} />
                        ) : (
                          <Plus color="#2e9b5a" size={20} />
                        )}
                        {label}
                      </p>
                    ))}
                    {!items.length && (
                      <p>No features will be {i ? 'removed' : 'added'}.</p>
                    )}
                  </div>
                ))}
              </div>
              <div className="ws-table">
                <table>
                  <thead>
                    <tr>
                      <th>Feature</th>
                      <th>Current: {current}</th>
                      <th>New: {proposed.name}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {featureGroups.map(({ group, features }) => (
                      <Fragment key={group}>
                        <tr>
                          <td className="plan-section" colSpan={3}>
                            {group}
                          </td>
                        </tr>
                        {features.map(({ label }) => (
                          <tr key={label}>
                            <td>
                              {label}{' '}
                              {added.includes(label) ? (
                                <StatusBadge tone="positive">Added</StatusBadge>
                              ) : removed.includes(label) ? (
                                <StatusBadge tone="negative">
                                  Removed
                                </StatusBadge>
                              ) : null}
                            </td>
                            {[plan, proposed].map((p) => (
                              <td key={p.id}>
                                {p.enabled?.includes(label) ? (
                                  <Check
                                    size={20}
                                    color="#2e9b5a"
                                    aria-label="Included"
                                  />
                                ) : (
                                  <X
                                    size={20}
                                    color="#d93a3a"
                                    aria-label="Excluded"
                                  />
                                )}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>
      {open && comparing && (
        <Modal
          className="ws-modal"
          title="Confirm Subscription Change"
          onClose={close}
        >
          <div className="ws-form">
            <dl className="ws-pairs">
              <div>
                <dt>Affected</dt>
                <dd>Apex Retail Solutions (MRC-0001)</dd>
              </div>
              <div>
                <dt>Current</dt>
                <dd>
                  {current} · {plan?.features ?? '—'} features
                </dd>
              </div>
              <div>
                <dt>New</dt>
                <dd>
                  {proposed.name} · {proposed.features} features
                </dd>
              </div>
            </dl>
            <h3>Potential impact</h3>
            <p>
              The merchant’s available functionality changes to match the new
              plan. This preview does not change billing or collect payments.
            </p>
            <div className="ws-footer">
              <button className="ws-btn" onClick={close}>
                Cancel
              </button>
              <button
                className="ws-btn primary"
                onClick={() => {
                  onChange(proposed.name);
                  setSelected('');
                  close();
                }}
              >
                Confirm Change
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
