import { useState } from 'react';
import { Check, Info, Plus } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { Badge, MerchantButton } from './Primitives';
import '../../styles/change-plan.css';
import { subscriptionPlans } from '../../data/subscription-plans';
export function ChangePlanDialog({
  onClose,
  onReview,
}: {
  onClose: () => void;
  onReview: (plan: string) => void;
}) {
  const [selected, setSelected] = useState<string>('Premium');
  return (
    <Modal
      title="Change plan"
      description="Choose the plan that fits your business. Available plans and features are set by Zellen."
      onClose={onClose}
      className="md-change-plan"
    >
      <div className="md-current-plan">
        <div>
          <h3>Pro</h3>
          <p>$149.00 / month</p>
        </div>
        <span>Renews Nov 14, 2027</span>
      </div>
      <fieldset className="md-plan-options">
        <legend>Choose a plan</legend>
        <div>
          {subscriptionPlans.map((plan) => (
            <label key={plan.name} data-selected={selected === plan.name}>
              <span>
                <input
                  type="radio"
                  aria-label={plan.name}
                  name="subscription-plan"
                  value={plan.name}
                  checked={selected === plan.name}
                  onChange={() => setSelected(plan.name)}
                />
                {plan.name}
                {plan.name === 'Pro' && <Badge tone="positive">Current</Badge>}
              </span>
              <p>
                <strong>{plan.price}</strong>
                <small>/ month</small>
              </p>
              <ul>
                {plan.features.map((feature) => (
                  <li key={feature}>
                    <Check size={21} />
                    {feature}
                  </li>
                ))}
              </ul>
            </label>
          ))}
        </div>
      </fieldset>
      <section className="md-plan-changes">
        <h3>What changes when you switch to {selected}</h3>
        {(selected === 'Premium'
          ? [
              'Services and bookings',
              'Memberships and recurring subscriptions',
              'Marketing and channel attribution',
              'Customer service automation',
            ]
          : selected === 'Basic'
            ? [
                'Contacts and leads',
                'Storefront and payment links',
                'Sales and conversion reports',
              ]
            : [
                'Sales pipeline and conversations',
                'Revenue analytics and AI agent',
              ]
        ).map((feature, index) => (
          <div key={feature} data-coming={selected === 'Premium' && index > 1}>
            <Plus size={23} />
            <span>
              {feature}
              {selected === 'Premium' && index > 1 && (
                <small> · Coming soon</small>
              )}
            </span>
          </div>
        ))}
      </section>
      <div className="md-plan-info">
        <Info size={21} />
        <p>
          New features become available as soon as you confirm the switch.
          Charges for the new plan follow your subscription terms.
        </p>
      </div>
      <footer>
        <MerchantButton onClick={onClose}>Cancel</MerchantButton>
        <MerchantButton
          variant="primary"
          disabled={selected === 'Pro'}
          onClick={() => onReview(selected)}
        >
          Switch to {selected}
        </MerchantButton>
      </footer>
    </Modal>
  );
}
