import {
  merchantActivity,
  riskAlerts,
  settlements,
} from './dashboard-fixtures';
import type {
  DashboardMetric,
  DashboardSnapshot,
  RiskAlert,
} from '../types/dashboard';

/** Fixed design content, unrelated to real account, payment or verification records. */
const metrics: DashboardMetric[] = [
  {
    id: 'active',
    label: 'Active merchants',
    value: '4,821',
    change: '+2.3%',
    description: 'Up 2.3% vs last period',
    tone: 'positive',
    trend: 'up',
  },
  {
    id: 'gmv',
    label: 'Platform GMV',
    value: '$1.24M',
    description: 'vs last period',
    tone: 'neutral',
  },
  {
    id: 'transactions',
    label: 'Total transactions',
    value: '89,440',
    change: '+5.1%',
    description: 'Up 5.1% vs last period',
    tone: 'positive',
    trend: 'up',
  },
  {
    id: 'failed',
    label: 'Failed payment rate',
    value: '1.8%',
    change: '-0.3%',
    description: 'Down 0.3% vs last period',
    tone: 'positive',
    trend: 'down',
  },
  {
    id: 'tickets',
    label: 'Open support tickets',
    value: '38',
    change: '+4',
    description: 'Up 4 vs last period',
    tone: 'negative',
    trend: 'up',
  },
  {
    id: 'kyc',
    label: 'Pending KYC',
    value: '12',
    description: 'No change vs last period',
    tone: 'neutral',
  },
];
const referenceAlerts: RiskAlert[] = [
  ...riskAlerts.slice(0, 4),
  // Only the visible copy is available for these Bento cards; hidden text is not invented.
  {
    id: 'risk-quickship',
    title: 'Merchant: QuickShip Ltd',
    severity: 'Medium',
    description: 'Recurring KYC document expiry n…',
    time: '5h ago',
  },
  {
    id: 'risk-urban-luxe',
    title: 'Merchant: Urban Luxe',
    severity: 'Medium',
    description: 'Settlement delay exceeding 48-h…',
    time: '6h ago',
  },
  {
    id: 'risk-tx441998',
    title: 'Txn: #TX-441998',
    severity: 'Medium',
    description: 'Refund request pending review fo…',
    time: '8h ago',
  },
  {
    id: 'risk-apex-retail',
    title: 'Merchant: Apex Retail',
    severity: 'Low',
    description: 'API rate limit threshold reached (…',
    time: '12h ago',
  },
];
const bentoAlerts: RiskAlert[] = [
  ...referenceAlerts,
  ...Array.from({ length: 128 }, (_, index): RiskAlert => ({
    id: `sample-risk-${index + 9}`,
    title: `Sample risk alert ${index + 9}`,
    severity: 'Low',
    description:
      'Illustrative design record; no real risk action is available.',
    time: 'Reference sample',
  })),
];
const week = [
  'Mon 18',
  'Tue 19',
  'Wed 20',
  'Thu 21',
  'Fri 22',
  'Sat 23',
  'Sun 24',
];
const curve = [
  100, 700, 580, 1450, 1200, 900, 2750, 2450, 2550, 2200, 2000, 1250, 1600,
  2250, 4200,
];
export const fixedV1Snapshot: DashboardSnapshot = {
  metrics,
  series: [],
  gmvTrend: curve.map((value, index) => ({
    label: `${week[Math.round((index * (week.length - 1)) / (curve.length - 1))]} · sample ${index + 1}`,
    value,
  })),
  alerts: referenceAlerts.slice(0, 4),
  settlements,
  refundVolume: 12430,
  chargebackRate: 0.42,
  paymentDistribution: [
    {
      label: 'Pending',
      value: 68,
      tone: 'positive',
      count: 142,
      amount: 190402,
    },
    { label: 'Processing', value: 32, tone: 'info', count: 67, amount: 104375 },
  ],
};
export const fixedBentoSnapshot: DashboardSnapshot = {
  ...fixedV1Snapshot,
  metrics: metrics
    .filter((metric) => metric.id !== 'gmv')
    .map((metric) =>
      metric.id === 'failed'
        ? { ...metric, label: 'Failed payments', description: 'Down 0.3%' }
        : metric.id === 'tickets'
          ? { ...metric, label: 'Opened tickets', description: 'Up 4' }
          : metric.id === 'kyc'
            ? { ...metric, description: 'No change' }
            : metric,
    ),
  alerts: bentoAlerts,
};
export const fixedMerchantActivity = merchantActivity;
