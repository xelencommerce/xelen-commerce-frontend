import { featureList } from '../data/plan-features';
import type { Plan } from '../hooks/use-plans';
export const featureGroups = [...new Set(featureList.map((f) => f.group))].map(
  (group) => ({
    group,
    features: featureList.filter((f) => f.group === group),
  }),
);
export function planPrice(plan: Plan) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: plan.currency,
  }).format(plan.cents / 100);
}
