import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/auth';
import {
  subscriptionPlans,
  type SubscriptionPlanSample,
} from '../data/subscriptions';
import { featureList } from '../data/plan-features';
export type Plan = SubscriptionPlanSample & {
  description: string;
  terms: string;
  currency: string;
  notice: string;
  minimum: string;
  trial: string;
  enabled: string[] | null;
};
const premium = featureList.map((f) => f.label);
const pro = featureList
  .filter((_, i) => ![7, 8, 12, 15].includes(i))
  .map((f) => f.label);
// The other plan rows supply counts only. Preserve those until a feature set is explicitly configured.
const initial: Plan[] = subscriptionPlans.map((p) => ({
  ...p,
  currency: 'USD',
  minimum: 'None',
  notice: p.id === 'pro' ? '14 days' : 'None',
  trial: '',
  description:
    p.id === 'pro'
      ? 'For growing merchants that need CRM, a storefront and analytics in one workspace.'
      : '',
  terms:
    p.id === 'pro'
      ? 'Renews automatically each billing period until cancelled by the Super Admin or merchant.'
      : '',
  enabled: p.id === 'pro' ? pro : p.id === 'premium' ? premium : null,
}));
export function usePlans() {
  const { user, snapshot } = useAuth();
  const queryKey = ['admin-plans', user?.id, snapshot.generation];
  const client = useQueryClient();
  const { data: plans = initial } = useQuery<Plan[]>({
    queryKey,
    initialData: initial,
    queryFn: skipToken,
    staleTime: Infinity,
    meta: { protected: true },
  });
  function save(plan: Plan) {
    client.setQueryData<Plan[]>(queryKey, (old) =>
      old?.some((p) => p.id === plan.id)
        ? old.map((p) => (p.id === plan.id ? plan : p))
        : [plan, ...(old ?? initial)],
    );
  }
  return { plans, save };
}
