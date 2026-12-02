import { z } from 'zod';
export const metricSchema = z.object({
  availability: z.enum(['available', 'unavailable']),
  value: z.number().nullable(),
  reason: z.string().optional(),
  semantics: z.string().optional(),
});
const financialSchema = metricSchema.extend({
  currency: z.string().nullable(),
});
const dateRangeSchema = z.object({
  start: z.string(),
  end: z.string(),
  timezone: z.literal('UTC'),
});
const paginationSchema = z.object({
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
  totalPages: z.number(),
});
export const overviewSchema = z.object({
  dateRange: dateRangeSchema,
  activeMerchants: z.number(),
  registeredMerchants: z.number(),
  environment: z.enum(['local', 'staging', 'production']),
  metrics: z.object({
    activeMerchants: metricSchema,
    platformGmv: financialSchema,
    totalTransactions: financialSchema,
    failedPaymentRate: financialSchema,
    openSupportTickets: metricSchema,
    pendingKyc: metricSchema,
  }),
  gmv: financialSchema.extend({ series: z.array(z.unknown()) }),
  paymentHealth: financialSchema.extend({
    distribution: z.array(z.unknown()),
    refundVolume: z.number().nullable(),
    chargebackRate: z.number().nullable(),
  }),
  settlements: financialSchema.extend({ items: z.array(z.unknown()) }),
  riskAlerts: metricSchema.extend({
    items: z.array(z.unknown()),
    pagination: paginationSchema,
  }),
});
export const activityPageSchema = z.object({
  availability: z.literal('available'),
  items: z.array(
    z.object({
      id: z.string(),
      merchantId: z.string(),
      name: z.string().nullable(),
      status: z.enum(['REGISTERED', 'BUSINESS_PROFILE_UPDATED', 'DEMO_SEEDED']),
      plan: z.string().nullable(),
      date: z.string(),
      isDemo: z.boolean().default(false),
    }),
  ),
  pagination: paginationSchema,
});
export type DashboardReport = {
  period: 'today' | 'weekly' | 'monthly' | 'custom';
  start?: string;
  end?: string;
};
export type DashboardOverview = z.infer<typeof overviewSchema>;
