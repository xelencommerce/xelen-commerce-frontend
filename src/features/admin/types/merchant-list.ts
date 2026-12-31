export const merchantStatuses = [
  'Verified',
  'Pending',
  'Suspended',
  'Under Review',
] as const;
export const merchantPlans = ['Basic', 'Pro', 'Scale', 'Enterprise'] as const;
export type MerchantStatus = (typeof merchantStatuses)[number];
export type MerchantPlan = (typeof merchantPlans)[number] | 'Premium';
export type MerchantListItem = {
  id: string;
  name: string;
  businessType: string;
  status: MerchantStatus;
  plan: MerchantPlan;
  risk: number | null;
  riskLevel: 'Low' | 'Med' | 'High' | null;
  connectedChannels: number;
  joinedAt: string;
  isSample: true;
};
export type MerchantListFilters = {
  statuses: MerchantStatus[] | null;
  plans: MerchantPlan[] | null;
  channels: number[] | null;
  maxRisk: number | null;
  start: string;
  end: string;
};
export type MerchantSort = {
  key: 'name' | 'risk' | 'joinedAt';
  direction: 'asc' | 'desc';
};
