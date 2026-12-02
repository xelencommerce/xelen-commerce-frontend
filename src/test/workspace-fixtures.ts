const unavailable = {
  availability: 'unavailable',
  value: null,
  reason: 'SOURCE_NOT_CONFIGURED',
};
const financial = { ...unavailable, currency: null };
export const fixtureOverview = {
  dateRange: { start: '2026-12-03', end: '2026-12-03', timezone: 'UTC' },
  activeMerchants: 8,
  registeredMerchants: 12,
  environment: 'staging',
  metrics: {
    activeMerchants: { availability: 'available', value: 8 },
    platformGmv: financial,
    totalTransactions: financial,
    failedPaymentRate: financial,
    openSupportTickets: unavailable,
    pendingKyc: unavailable,
  },
  gmv: { ...financial, series: [] },
  paymentHealth: {
    ...financial,
    distribution: [],
    refundVolume: null,
    chargebackRate: null,
  },
  settlements: { ...financial, items: [] },
  riskAlerts: {
    ...unavailable,
    items: [],
    pagination: { page: 1, pageSize: 10, total: 0, totalPages: 0 },
  },
};
export const fixtureActivity = Array.from({ length: 12 }, (_, index) => ({
  id: 'fixture-event-' + index,
  merchantId: 'fixture-merchant-' + index,
  name: '[STAGING DEMO] Merchant ' + String(index + 1).padStart(2, '0'),
  status: 'DEMO_SEEDED',
  isDemo: true,
  plan: null,
  date: '2026-12-03T10:00:00.000Z',
}));
