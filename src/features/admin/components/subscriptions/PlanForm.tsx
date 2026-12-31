import { useCallback, useState } from 'react';
import { ArrowLeft, Info } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { featureList } from '../../data/plan-features';
import type { Plan } from '../../hooks/use-plans';
import { planPrice, featureGroups } from '../../lib/plans';
const defaults: Plan = {
  id: '',
  name: '',
  status: 'Active',
  currency: 'USD',
  cents: 0,
  merchants: 0,
  features: 4,
  updated: '',
  billing: 'Monthly',
  trial: '',
  terms: '',
  minimum: 'None',
  notice: 'None',
  description: '',
  enabled: featureList
    .filter((_, i) => [0, 1, 4, 5].includes(i))
    .map((f) => f.label),
};

export function PlanForm({
  source,
  duplicate = false,
  plans,
  back,
  save,
}: {
  source: Plan | undefined;
  duplicate?: boolean;
  plans: Plan[];
  back: () => void;
  save: (plan: Plan) => void;
}) {
  const editing = source && !duplicate;
  const [draft, setDraft] = useState<Plan>(() =>
    duplicate && source
      ? { ...source, id: '', name: source.name + ' copy', merchants: 0 }
      : (source ?? defaults),
  );
  const [price, setPrice] = useState(
    source ? (source.cents / 100).toFixed(2) : '',
  );
  const [trial, setTrial] = useState(Boolean(draft.trial));
  const [attempt, setAttempt] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const close = useCallback(() => setConfirm(false), []);
  const name = draft.name.trim();
  const nameError = !name
    ? 'Plan name is required.'
    : plans.some(
          (p) =>
            p.id !== draft.id && p.name.toLowerCase() === name.toLowerCase(),
        )
      ? 'A plan with this name already exists.'
      : '';
  const priceError = !/^\d{1,9}(\.\d{1,2})?$/.test(price) || Number(price) <= 0;
  const trialError =
    trial &&
    (!/^\d+$/.test(draft.trial) ||
      Number(draft.trial) < 1 ||
      !Number.isSafeInteger(Number(draft.trial)));
  const count = draft.enabled?.length ?? draft.features;
  const plan = {
    ...draft,
    name,
    cents: Math.round(Number(price) * 100),
    trial: trial ? draft.trial : '',
    features: count,
  };
  function update(values: Partial<Plan>) {
    setDraft((p) => ({ ...p, ...values }));
  }
  function commit() {
    save({
      ...plan,
      id: plan.id || crypto.randomUUID(),
      updated: new Date().toISOString().slice(0, 10),
    });
  }
  const summary = [
    ['Plan name', name || '—'],
    ['Status', plan.status],
    ['Price', priceError ? '—' : planPrice(plan)],
    ['Billing frequency', plan.billing],
    ['Trial period', plan.trial ? plan.trial + ' days' : 'Off'],
    ['Features included', count + ' of 17'],
  ];
  return (
    <form
      className="ws-page plan-page"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setAttempt(true);
        if (nameError || priceError || trialError) {
          e.currentTarget
            .querySelector<HTMLInputElement>(
              nameError
                ? '[name=name]'
                : priceError
                  ? '[name=price]'
                  : '[name=trial]',
            )
            ?.focus();
          return;
        }
        if (editing && source.merchants > 0) setConfirm(true);
        else commit();
      }}
    >
      <header className="plan-head">
        <button type="button" onClick={back} className="ws-link">
          <ArrowLeft size={22} />
          Back to {editing ? 'Plan Details' : 'Subscription Management'}
        </button>
        <h1>
          {editing ? 'Edit Plan: ' + source.name : 'Create Subscription Plan'}
        </h1>
        <p>
          {editing
            ? 'Update pricing, billing terms and feature access for this plan.'
            : 'Set pricing, billing terms and the features merchants on this plan can access.'}
        </p>
      </header>
      <div className="ws-grid">
        <div className="plan-stack">
          <section className="ws-card ws-form">
            <h2>Basic Information</h2>
            <small>
              Name the plan and choose whether it can be assigned to merchants.
            </small>
            <label className="ws-field">
              Plan name *
              <input
                name="name"
                required
                maxLength={100}
                value={draft.name}
                aria-invalid={attempt && !!nameError}
                placeholder="e.g. Growth"
                onChange={(e) => update({ name: e.target.value })}
              />
              {attempt && nameError && (
                <span className="ws-error" role="alert">
                  {nameError}
                </span>
              )}
            </label>
            <label className="ws-field">
              Description (optional)
              <textarea
                value={draft.description}
                onChange={(e) => update({ description: e.target.value })}
                placeholder="Describe who this plan is for (internal only)"
              />
            </label>
            <div className="ws-field">
              Plan status *
              <div className="plan-pair">
                {['Active', 'Inactive'].map((status) => (
                  <label className="plan-choice" key={status}>
                    <input
                      type="radio"
                      name="status"
                      checked={draft.status === status}
                      onChange={() => update({ status })}
                    />
                    <span>
                      {status}
                      <small>
                        {status === 'Active'
                          ? 'Available for assignment'
                          : 'Hidden from assignment'}
                      </small>
                    </span>
                  </label>
                ))}
              </div>
              <small>
                Inactive plans stay configured but can’t be assigned to
                merchants.
              </small>
            </div>
          </section>
          <section className="ws-card ws-form">
            <h2>Pricing and Billing</h2>
            <small>
              Prices and terms are configurable — no values are fixed in the
              platform.
            </small>
            <div className="plan-pair">
              <label className="ws-field">
                Subscription price *
                <input
                  name="price"
                  inputMode="decimal"
                  required
                  aria-invalid={attempt && priceError}
                  value={price}
                  placeholder="$ 0.00"
                  onChange={(e) => setPrice(e.target.value)}
                />
                {attempt && priceError && (
                  <span role="alert" className="ws-error">
                    Enter a subscription price.
                  </span>
                )}
              </label>
              <label className="ws-field">
                Currency *
                <select
                  value={draft.currency}
                  onChange={(e) => update({ currency: e.target.value })}
                >
                  <option value="USD">USD — US Dollar</option>
                  <option value="GBP">GBP — British Pound</option>
                  <option value="EUR">EUR — Euro</option>
                </select>
              </label>
            </div>
            <div className="ws-field">
              Billing frequency *
              <div className="plan-pair">
                {['Monthly', 'Annual'].map((billing) => (
                  <label key={billing} className="plan-choice">
                    <input
                      name="billing"
                      type="radio"
                      checked={draft.billing === billing}
                      onChange={() => update({ billing })}
                    />
                    <span>
                      {billing}
                      <small>
                        {billing === 'Monthly'
                          ? 'Billed every month'
                          : 'Billed every 12 months'}
                      </small>
                    </span>
                  </label>
                ))}
              </div>
              {draft.billing === 'Monthly, Annual' && (
                <small>Monthly and annual billing enabled</small>
              )}
            </div>
            <label className="ws-field">
              Billing terms
              <textarea
                placeholder="e.g. Renews automatically each billing period until cancelled."
                value={draft.terms}
                onChange={(e) => update({ terms: e.target.value })}
              />
              <small>Shown to admins and used in plan documentation.</small>
            </label>
            <div className="plan-pair">
              {(['minimum', 'notice'] as const).map((key) => (
                <label className="ws-field" key={key}>
                  {key === 'minimum'
                    ? 'Minimum commitment'
                    : 'Cancellation notice'}{' '}
                  (optional)
                  <select
                    value={draft[key]}
                    onChange={(e) => update({ [key]: e.target.value })}
                  >
                    {[
                      'None',
                      ...(key === 'minimum'
                        ? ['1 month', '3 months', '6 months', '12 months']
                        : ['7 days', '14 days', '30 days']),
                    ].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            <div className="plan-info">
              <label className="ws-check">
                <input
                  className="plan-switch"
                  type="checkbox"
                  checked={trial}
                  onChange={(e) => setTrial(e.target.checked)}
                />
                <span>
                  Offer a trial period
                  <small>
                    Optional — only if trials are supported by the billing
                    configuration.
                  </small>
                </span>
              </label>
              <input
                aria-label="Trial length in days"
                name="trial"
                inputMode="numeric"
                aria-invalid={attempt && trialError}
                disabled={!trial}
                placeholder="Trial length (days)"
                value={draft.trial}
                onChange={(e) => update({ trial: e.target.value })}
              />
            </div>
            {attempt && trialError && (
              <span role="alert" className="ws-error">
                Enter a positive number of days.
              </span>
            )}
          </section>
          <section className="ws-card ws-form">
            <h2>Feature Access</h2>
            <small>
              Select the functionality merchants on this plan can access.
              Entitlements apply to every merchant on the plan.
            </small>
            {draft.enabled === null && (
              <p role="note">
                This plan includes {count} features. Selecting features here
                replaces the previous configuration.
              </p>
            )}
            {featureGroups.map(({ group, features }) => {
              const enabled = draft.enabled ?? [];
              const selected = features.filter((f) =>
                enabled.includes(f.label),
              );
              const all = selected.length === features.length;
              return (
                <div key={group} className="plan-group">
                  <header>
                    <strong>{group}</strong>
                    <small>
                      {selected.length} of {features.length}
                    </small>
                    <button
                      type="button"
                      className="ws-link"
                      onClick={() =>
                        update({
                          enabled: all
                            ? enabled.filter(
                                (s) => !features.some((f) => f.label === s),
                              )
                            : [
                                ...new Set([
                                  ...enabled,
                                  ...features.map((f) => f.label),
                                ]),
                              ],
                        })
                      }
                    >
                      {all ? 'Disable all' : 'Enable all'}
                    </button>
                  </header>
                  {features.map(({ label, description }) => (
                    <label className="ws-check" key={label}>
                      <input
                        type="checkbox"
                        checked={enabled.includes(label)}
                        className="plan-switch"
                        onChange={(e) =>
                          update({
                            enabled: e.target.checked
                              ? [...enabled, label]
                              : enabled.filter((f) => f !== label),
                          })
                        }
                      />
                      <span>
                        {label}
                        <small>{description}</small>
                      </span>
                    </label>
                  ))}
                </div>
              );
            })}
          </section>
          <footer className="ws-card ws-toolbar">
            <div>
              <small>Fields marked * are required.</small>
            </div>
            <button className="ws-btn" type="button" onClick={back}>
              Cancel
            </button>
            <button className="ws-btn primary" type="submit">
              {editing ? 'Save Changes' : 'Create Plan'}
            </button>
          </footer>
        </div>
        <aside className="ws-card ws-form plan-aside">
          <h2>Plan Summary</h2>
          <dl className="ws-pairs">
            {summary.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="plan-info">
            <Info size={16} />
            <small>
              {editing
                ? 'Price and feature changes may affect the ' +
                  source.merchants +
                  ' merchants on this plan.'
                : 'After creation, the plan appears in Subscription Plans.'}{' '}
              Changes are local to this preview.
            </small>
          </div>
        </aside>
      </div>
      {confirm && source && (
        <Modal
          title="Confirm Plan Changes"
          className="ws-modal"
          onClose={close}
        >
          <div className="ws-form">
            <dl className="ws-pairs">
              {[
                [
                  'Affected',
                  source.name +
                    ' plan · ' +
                    source.merchants +
                    ' assigned merchants',
                ],
                [
                  'Current',
                  planPrice(source) + ' · ' + source.features + ' features',
                ],
                ['New', planPrice(plan) + ' · ' + count + ' features'],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <h3>Potential impact</h3>
            <p>
              How this change applies to existing subscribers depends on the
              billing configuration. No billing changes will be made in this
              preview.
            </p>
            <div className="ws-footer">
              <button type="button" className="ws-btn" onClick={close}>
                Cancel
              </button>
              <button type="button" className="ws-btn primary" onClick={commit}>
                Confirm Changes
              </button>
            </div>
          </div>
        </Modal>
      )}
    </form>
  );
}
