import type {
  ChartPoint,
  MerchantDashboardData,
  MerchantView,
  Metric,
  SampleRow,
  TableData,
} from '../types/dashboard';

export const sampleBusiness = {
  name: 'Apex Retail Solutions',
  accountId: 'MRC-0001',
  industry: 'Sneakers & streetwear',
  plan: 'Pro Subscription',
  status: 'Active',
  billing: 'Monthly',
  start: '14 Mar 2027',
  renewal: '14 Nov 2027',
  storeLink: 'zellen.shop/apex-retail',
} as const;
export const channelPerformance = [
  {
    label: 'Instagram bio',
    icon: 'instagram',
    visits: 4820,
    orders: 312,
    conversion: '6.5%',
  },
  {
    label: 'TikTok bio',
    icon: 'tiktok',
    visits: 3410,
    orders: 186,
    conversion: '5.5%',
  },
  {
    label: 'Direct link 2',
    icon: 'link',
    visits: 1960,
    orders: 96,
    conversion: '4.9%',
  },
  {
    label: 'WhatsApp broadcast',
    icon: 'whatsapp',
    visits: 1290,
    orders: 61,
    conversion: '4.7%',
  },
  {
    label: 'Direct link',
    icon: 'link',
    visits: 1000,
    orders: 24,
    conversion: '2.4%',
  },
] as const;
export const inboxChannels = [
  { label: 'Instagram DMs', icon: 'instagram', count: 9 },
  { label: 'WhatsApp', icon: 'whatsapp', count: 6 },
  { label: 'TikTok DMs & comments', icon: 'tiktok', count: 3 },
  { label: 'Facebook Messenger', icon: 'facebook', count: 2 },
  { label: 'Email', icon: 'email', count: 1 },
  { label: 'Store page chat', icon: 'store', count: 0 },
] as const;
export const leadStages = [
  { label: 'New', value: 48 },
  { label: 'Contacted', value: 31 },
  { label: 'Qualified', value: 14 },
  { label: 'Converted', value: 9 },
];
export const revenuePoints: ChartPoint[] = [
  4200, 5100, 4400, 6000, 6600, 7800, 7200,
].map((value, i) => ({
  value,
  label: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]!,
}));
export const activityPoints: ChartPoint[] = [
  45, 65, 91, 78, 116, 104, 139, 128, 151, 136, 168, 157, 145, 185, 174, 198,
  181, 216, 252, 285,
].map((value, i) => ({ value, label: `Point ${i + 1}` }));
export const acquisitionPoints: ChartPoint[] = [
  38, 70, 56, 89, 118, 103, 134, 158, 141, 128, 164, 190, 174, 199, 182, 159,
  208, 239, 222, 254, 279, 247, 296, 328, 311, 344, 375,
].map((value, i) => ({ value, label: `Day ${i + 1}` }));
export const conversionPoints: ChartPoint[] = [
  1.8, 2.2, 1.9, 2.4, 2.8, 2.5, 3, 2.8, 3.3, 3.6, 3.3, 3.1, 3.6, 4, 3.7, 3.5,
  3.8, 4.2, 4.1, 4.5, 4.3, 4.8, 5.1, 5.6,
].map((value, i) => ({ value, label: `Point ${i + 1}` }));
export const monthlyCustomers: ChartPoint[] = [
  { label: 'Jun', value: 2500 },
  { label: 'Jul', value: 2970 },
  { label: 'Aug', value: 2000 },
  { label: 'Sep', value: 3420 },
  { label: 'Oct', value: 3230 },
  { label: 'Nov', value: 2750 },
];
export const monthLabels = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
export const weekLabels = [
  'Mon 18',
  'Tue 19',
  'Wed 20',
  'Thu 21',
  'Fri 22',
  'Sat 23',
  'Sun 24',
];
const green = '#3cb46e',
  blue = '#355dbc',
  yellow = '#e9b342',
  gray = '#e4e4e4';
const payment = (retail: boolean): Metric[] => [
  {
    label: 'Payment success rate',
    value: '97.2%',
    change: '+0.8%',
    description: 'vs 96.4% last period',
  },
  {
    label: 'Failed payments',
    value: '156',
    change: '+2.3%',
    description:
      'Top reasons: insufficient funds 42%, expired card 28%, bank declined 18%',
  },
  {
    label: 'Refund rate',
    value: retail ? '3.4%' : '2.1% of total',
    change: '-0.6%',
    description: 'of total orders',
  },
  {
    label: 'Refund total',
    value: '$12,840',
    change: '+2.3%',
    description: 'For current period',
  },
  {
    label: 'Chargebacks',
    value: retail ? '8' : '8 count',
    change: '+2.3%',
    description: '$2,190 total value',
  },
];
const stats = (
  labels: string[],
  values: string[],
  descriptions: string[],
): Metric[] =>
  labels.map((label, i) => ({
    label,
    value: values[i]!,
    description: descriptions[i]!,
  }));
const dashboardData: Record<MerchantView, MerchantDashboardData> = {
  retail: {
    view: 'retail',
    revenue: [
      {
        label: 'Gross revenue',
        value: '$48,234.50',
        change: '+12.3%',
        trend: 'up',
        description: 'vs $42,946.20 yesterday',
      },
      {
        label: 'Net revenue',
        value: '$44,891.20',
        change: '+10.8%',
        trend: 'up',
        description: 'After refunds and fees',
      },
      {
        label: 'Average order value',
        value: '$156.40',
        change: '+2.1%',
        trend: 'up',
        description: 'vs $153.11 yesterday',
      },
    ],
    categories: [
      { label: 'Sneakers', value: 35, color: green },
      { label: 'Tracksuits', value: 28, color: blue },
      { label: 'Accessories', value: 22, color: yellow },
      { label: 'Other', value: 15, color: gray },
    ],
    activityTitle: 'Orders',
    activity: {
      label: 'Orders placed',
      value: '1,053',
      description: 'vs. 9.4% previous period',
    },
    activityStats: stats(
      [
        'Pending',
        'Processing',
        'Fulfilled',
        'Cancelled',
        'Returned',
        'Avg. fulfilment',
      ],
      ['156', '84', '754', '29', '30', '1 day'],
      [
        'Awaiting payment',
        'Being packed',
        '72% of orders',
        '2.8% of orders',
        '2.8% of orders',
        '0.3 days vs last week',
      ],
    ),
    payment: payment(true),
  },
  bookings: {
    view: 'bookings',
    revenue: [
      {
        label: 'Booking revenue',
        value: '$18,420.00',
        change: '+12.3%',
        trend: 'up',
        description: 'vs $42,946.20 yesterday',
      },
      {
        label: 'Avg booking value',
        value: '$92.10',
        change: '+10.8%',
        trend: 'up',
        description: 'After refunds and fees',
      },
      {
        label: 'Booked value (next 7 days)',
        value: '$6,300.00',
        change: '+2.1%',
        trend: 'up',
        description: 'vs $153.11 yesterday',
      },
    ],
    categories: [
      { label: 'Consultations', value: 48, color: green },
      { label: 'Packages', value: 27, color: blue },
      { label: 'Workshops', value: 17, color: yellow },
      { label: 'Custom offers', value: 8, color: gray },
    ],
    activityTitle: 'Orders',
    activity: {
      label: 'Bookings this period',
      value: '200',
      description: 'vs. 104 previous period',
    },
    activityStats: stats(
      [
        'Confirmed',
        'Awaiting provider',
        'Completed',
        'Cancelled',
        'No-show',
        'Rescheduled',
      ],
      ['156', '84', '112', '7', '2', '6'],
      [
        'Ready to sync',
        'Pending to proceed',
        '72% of bookings',
        '2.8% of bookings',
        '2.8% of bookings',
        '0.3 days vs last week',
      ],
    ),
    payment: payment(false),
  },
  digital: {
    view: 'digital',
    revenue: [
      {
        label: 'Sales revenue',
        value: '$22,960.00',
        change: '+12.3%',
        trend: 'up',
        description: 'vs $12,946.20 yesterday',
      },
      {
        label: 'Units sold',
        value: '642',
        change: '+10.8%',
        trend: 'up',
        description: 'vs 8.1% yesterday',
      },
      {
        label: 'Avg Sale Price',
        value: '$35.76',
        change: '+2.1%',
        trend: 'up',
        description: 'vs $153.11 yesterday',
      },
    ],
    categories: [
      { label: 'Online courses', value: 48, color: green },
      { label: 'Downloads & templates', value: 27, color: blue },
      { label: 'Memberships', value: 17, color: yellow },
      { label: 'Bundles', value: 8, color: gray },
    ],
    activityTitle: 'Sales & access',
    activity: {
      label: 'Sales this period',
      value: '642',
      description: 'vs. 104 previous period',
    },
    activityStats: stats(
      [
        'Access granted',
        'Access pending',
        'Active learners',
        'Refund requests',
        'Refunded',
        'Download issues',
      ],
      ['638', '4', '388', '12', '9', '3'],
      [
        'Ready to sync',
        'Pending to proceed',
        '72% of learners',
        '2.8% of products',
        '2.8% of products',
        '0.3 days vs last week',
      ],
    ),
    payment: payment(false),
  },
};
/** Local presentation boundary; replace only when Merchant analytics integration is approved. */
export const merchantDashboardSource = {
  get: (view: MerchantView): MerchantDashboardData => dashboardData[view],
};

const appointmentCells = [
  [
    'Today, 11:00',
    'Aisha K. · 30-min consultation',
    'Confirmed',
    'Dr. Mia Hart',
    'Instagram bio',
    '$90',
  ],
  [
    'Today, 15:30',
    'James O. · Strategy session (60 min)',
    'Awaiting',
    'Dr. Mia Hart',
    'TikTok link',
    '$160',
  ],
  [
    'Wed 14, 10:00',
    'Sofia R. · 30-min consultation',
    'Confirmed',
    'Leo Grant',
    'WhatsApp',
    '$90',
  ],
  [
    'Wed 14, 13:00',
    'Mark T. · Intro therapy call',
    'Rescheduled',
    'Sana Patel',
    'Instagram bio',
    '$70',
  ],
  [
    'Wed 14, 16:00',
    'Olivia V. · Strategy session (60 min)',
    'Confirmed',
    'Leo Grant',
    'Direct link',
    '$160',
  ],
  [
    'Thu 15, 09:30',
    'Ben A. · 30-min consultation',
    'Awaiting',
    'Sana Patel',
    'TikTok link',
    '$90',
  ],
  [
    'Thu 15, 14:00',
    'Ina M. · Group workshop seat',
    'Confirmed',
    'Dr. Mia Hart',
    'Instagram story',
    '$45',
  ],
  [
    'Fri 16, 12:00',
    'Tom W. · Intro therapy call',
    'Confirmed',
    'Sana Patel',
    'Facebook',
    '$70',
  ],
];
const offerCells = [
  ['#1', 'Instagram Growth Masterclass', 'Live', 'Course', '214', '$10,486'],
  ['#2', 'Content Calendar Template Pack', 'Live', 'Download', '168', '$3,192'],
  ['#3', 'Creator Membership (monthly)', 'Live', 'Membership', '122', '$3,416'],
  ['#4', 'Brand Deals Starter Bundle', 'Live', 'Bundle', '58', '$3,422'],
  ['#5', 'Reels Editing Presets', 'Live', 'Download', '52', '$936'],
  ['#6', '1:1 Portfolio Review', 'Paused', 'Custom offer', '16', '$1,040'],
  ['#7', 'Live Q&A Replay', 'Live', 'Recording', '12', '$468'],
  ['#8', 'Pricing Guide e-book', 'Draft', 'E-book', '0', '$0'],
];
const ticketCells = [
  [
    '#TK-1042',
    'Payment gateway issue',
    'Open',
    'Maria Lopez',
    '10 Jul 2025',
    '—',
  ],
  [
    '#TK-1038',
    'Refund dispute',
    'In Progress',
    'David Kim',
    '08 Jul 2025',
    '—',
  ],
  [
    '#TK-1015',
    'Account setup help',
    'Resolved',
    'Sarah Adams',
    '01 Jul 2025',
    '02 Jul 2025',
  ],
  [
    '#TK-0998',
    'Channel integration',
    'Resolved',
    'Maria Lopez',
    '25 Jun 2025',
    '26 Jun 2025',
  ],
  [
    '#TK-0971',
    'Billing inquiry',
    'Resolved',
    'David Kim',
    '15 Jun 2025',
    '16 Jun 2025',
  ],
  [
    '#TK-0945',
    'Product import error',
    'Resolved',
    'Sarah Adams',
    '01 Jun 2025',
    '03 Jun 2025',
  ],
  [
    '#TK-0912',
    'API authentication',
    'Closed',
    'Maria Lopez',
    '20 May 2025',
    '31 May 2025',
  ],
  [
    '#TK-0889',
    'Webhook configuration',
    'Closed',
    'David Kim',
    '10 May 2025',
    '12 May 2025',
  ],
];
function rows(cells: string[][], count: number, kind: string): SampleRow[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `${kind}-${i + 1}`,
    status: 2,
    cells: cells[i] ?? [
      `Sample ${i + 1}`,
      `Sample ${kind} ${i + 1}`,
      kind === 'ticket' ? 'Closed' : 'Draft',
      'Sample',
      '—',
      '—',
    ],
  }));
}
export const appointments: TableData = {
  title: 'Upcoming appointments',
  badge: '14',
  columns: [
    'Date & time',
    'Client · Service',
    'Provider status',
    'Provider',
    'Booked via',
    'Price',
  ],
  rows: rows(appointmentCells, 14, 'appointment'),
};
export const offers: TableData = {
  title: 'Top offers',
  badge: '14',
  columns: ['Rank', 'Offer', 'Status', 'Type', 'Sales', 'Revenue'],
  rows: rows(offerCells, 14, 'offer'),
};
export const supportHistory: TableData = {
  title: 'Recent history',
  badge: '2 open',
  columns: [
    'Ticket ID',
    'Subject',
    'Status',
    'Assigned agent',
    'Opened',
    'Resolved',
  ],
  rows: rows(ticketCells, 23, 'ticket'),
};
export const supportMetrics: Metric[] = [
  {
    label: 'Open tickets',
    value: '7',
    trend: 'up',
    tone: 'negative',
    description: '2 awaiting your reply',
  },
  {
    label: 'Avg. response time',
    value: '2.4 hours',
    change: '-18%',
    trend: 'down',
    description: 'vs 2.9 hours last period',
  },
  {
    label: 'Resolved this period',
    value: '43',
    change: '+12%',
    trend: 'up',
    description: 'vs 38 last period',
  },
];
