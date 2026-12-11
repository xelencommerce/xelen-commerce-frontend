import type {
  MerchantProfileReference,
  ProfileMessage,
} from '../types/merchant-profile';

// Browser-rendered Figma prototype 1112:2903 and its linked states. Frontend samples only.
export const merchantProfileReference: MerchantProfileReference = {
  id: 'REF-MERCHANT-0001',
  name: 'Apex Retail Solutions',
  account: 'ACC-B829-014',
  status: 'Under Review',
  legalName: 'Apex Retail Solutions Ltd',
  tradingName: 'Apex Retail',
  businessType: 'LLC',
  industry: 'Electronics',
  address: '42 Commerce Street, London, UK',
  taxId: 'GB123456789',
  contact: 'Sarah Johnson',
  email: 'sarah@apexretail.com',
  phone: '+44 7700 900123',
  created: '15 Jan 2024',
  lastActive: '12 Jul 2025',
  tier: 'Partially Verified',
  documents: [
    {
      id: 'incorporation',
      name: 'Certificate of Incorporation',
      uploadedAt: '15 Jan 2027',
      status: 'Pending',
      file: 'PDF · 2.4 MB',
    },
    {
      id: 'passport',
      name: 'Director ID (Passport)',
      uploadedAt: '15 Jan 2027',
      status: 'Approved',
      file: 'Not supplied in reference',
    },
    {
      id: 'address',
      name: 'Proof of Address',
      uploadedAt: '16 Jan 2027',
      status: 'Pending',
      file: 'Not supplied in reference',
    },
    {
      id: 'bank',
      name: 'Bank Statement',
      uploadedAt: '20 Jan 2026',
      status: 'Pending',
      file: 'Not supplied in reference',
    },
    {
      id: 'sales',
      name: 'Proof on Sells',
      uploadedAt: '',
      status: 'Rejected',
      file: 'Not supplied in reference',
    },
  ],
  users: [
    {
      name: 'Sarah Johnson',
      email: 'sarah@apexretail.com',
      role: 'Owner',
      lastLogin: '12 Jul 2027',
    },
    {
      name: 'James Mitchell',
      email: 'james@apexretail.com',
      role: 'Admin',
      lastLogin: '11 Jul 2027',
    },
    {
      name: 'Emily Chen',
      email: 'emily@apexretail.com',
      role: 'Finance',
      lastLogin: '10 Jul 2027',
    },
    {
      name: 'Tom Harris',
      email: 'tom@apexretail.com',
      role: 'Support',
      lastLogin: '09 Jul 2027',
    },
    {
      name: 'Michael Smith',
      email: 'michael@apexretail.com',
      role: 'Support',
      lastLogin: '04 Jul 2027',
    },
  ],
  tickets: [
    {
      id: '#TK-1042',
      subject: 'Payment gateway issue',
      status: 'Open',
      agent: 'Maria Lopez',
      opened: '10 Jul 2025',
      resolved: null,
    },
    {
      id: '#TK-1038',
      subject: 'Refund dispute',
      status: 'In Progress',
      agent: 'David Kim',
      opened: '08 Jul 2025',
      resolved: null,
    },
    {
      id: '#TK-1015',
      subject: 'Account setup help',
      status: 'Resolved',
      agent: 'Sarah Adams',
      opened: '01 Jul 2025',
      resolved: '02 Jul 2025',
    },
    {
      id: '#TK-0998',
      subject: 'Channel integration',
      status: 'Resolved',
      agent: 'Maria Lopez',
      opened: '25 Jun 2025',
      resolved: '26 Jun 2025',
    },
    {
      id: '#TK-0971',
      subject: 'Billing inquiry',
      status: 'Resolved',
      agent: 'David Kim',
      opened: '15 Jun 2025',
      resolved: '16 Jun 2025',
    },
    {
      id: '#TK-0945',
      subject: 'Product import error',
      status: 'Resolved',
      agent: 'Sarah Adams',
      opened: '01 Jun 2025',
      resolved: '03 Jun 2025',
    },
    {
      id: '#TK-0912',
      subject: 'API authentication',
      status: 'Closed',
      agent: 'Maria Lopez',
      opened: '20 May 2025',
      resolved: '21 May 2025',
    },
    {
      id: '#TK-0889',
      subject: 'Webhook configuration',
      status: 'Closed',
      agent: 'David Kim',
      opened: '10 May 2025',
      resolved: '12 May 2025',
    },
    ...Array.from({ length: 15 }, (_, i) => ({
      id: `#SAMPLE-${i + 1}`,
      subject: `Sample support ticket ${i + 1}`,
      status: 'Closed' as const,
      agent: 'Sample agent',
      opened: '01 May 2025',
      resolved: '02 May 2025',
    })),
  ],
};
export const verificationChecks = [
  { text: 'Email verified', verified: true },
  { text: 'Phone verified', verified: true },
  { text: 'Business documents submitted', verified: true },
  { text: 'Identity not verified', verified: false },
  { text: 'Bank account not verified', verified: false },
];
export const profileFinanceReference = {
  months: ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'],
  refund: {
    value: '1.45%',
    trend: 'Down 0.3% vs last month',
    stats: [
      { label: 'Transactions', value: '1,245' },
      { label: 'Refunds', value: '18' },
      { label: 'Avg refund', value: '$127.40' },
    ],
    bars: [96, 86, 81, 76, 76, 73],
  },
  risk: {
    value: '2.1',
    level: 'Low risk',
    arc: 21,
    details: [
      { label: 'Refund rate', value: '1.2% (Low)' },
      { label: 'Volume spike', value: 'Normal' },
      { label: 'Chargebacks', value: '0.82%' },
    ],
    bars: [120, 143, 95, 164, 154, 131],
  },
  chargeback: {
    value: '0.82%',
    level: 'Low risk',
    trend: 'Up 0.2% vs last month',
    // Arc matches the illustration, not the percentage of a financial calculation.
    arc: 7,
    stats: [
      { label: 'Chargebacks', value: '10' },
      { label: 'Avg amount', value: '$389.50' },
    ],
  },
};
export const profileSubscriptionReference = {
  plan: 'Enterprise',
  price: '$499 / billed monthly',
  nextBilling: '15 Aug 2025',
  features: ['Unlimited products', 'Priority support', 'Advanced analytics'],
  options: [
    {
      name: 'Basic',
      description: 'Up to 100 products, email support',
      price: '$49/month',
    },
    {
      name: 'Pro',
      description: 'Up to 1,000 products, priority support, analytics',
      price: '$199/month',
    },
    {
      name: 'Custom',
      description: 'Custom limits and features',
      price: 'Contact sales',
    },
  ],
};
export const profileChannels = [
  {
    name: 'WhatsApp',
    connected: true,
    lastActivity: '12 Jul 2025',
    since: '15 Jan 2024',
    messagesSent: '12,450',
  },
  {
    name: 'Instagram',
    connected: true,
    lastActivity: '11 Jul 2025',
    since: null,
    messagesSent: null,
  },
  {
    name: 'TikTok',
    connected: false,
    lastActivity: null,
    since: null,
    messagesSent: null,
  },
  {
    name: 'Email',
    connected: true,
    lastActivity: '12 Jul 2025',
    since: null,
    messagesSent: null,
  },
];
export const reviewHistory = [
  {
    title: 'Approved: Certificate of Incorporation',
    detail:
      'By Sarah Adams on 18 Jan 2024 • All details verified, document is valid and matches company records',
    tone: 'green',
  },
  {
    title: 'Approved: Director ID (Passport)',
    detail:
      'By Sarah Adams on 18 Jan 2024 • Identity confirmed, photo and details match',
    tone: 'green',
  },
  {
    title: 'Resubmission requested: Proof of Address',
    detail:
      'By Marcus V. on 19 Jan 2024 • Utility bill is older than 3 months, please provide a recent one',
    tone: 'amber',
  },
  {
    title: 'Rejected: Bank Statement',
    detail: 'By Marcus V. on 21 Jan 2024 • Poor legibility, edges cut off',
    tone: 'red',
  },
  {
    title: 'Approved: Proof of Address',
    detail: 'By Sarah Adams on 25 Jan 2024 • Updated utility bill accepted',
    tone: 'green',
  },
  {
    title: 'Under review: Bank Statement',
    detail:
      'By David Kim on 12 Jul 2025 • Resubmitted statement received, pending verification',
    tone: 'gray',
  },
];
export const planHistory = [
  {
    date: '15 Jan 2025',
    title: 'Pro → Enterprise',
    detail:
      'Changed by Olaf Rivera • Manual override — merchant requested an upgrade for multi-channel support',
  },
  {
    date: '01 Jun 2024',
    title: 'Basic → Pro',
    detail:
      'Changed by System • Auto-upgrade — transaction volume exceeded the Basic tier threshold',
  },
  {
    date: '15 Mar 2024',
    title: 'Basic → Basic (renewed)',
    detail: 'Changed by System • Auto-renewal — annual billing cycle renewed',
  },
  {
    date: '15 Jan 2024',
    title: 'Subscribed to Basic',
    detail:
      'Changed by System • Initial plan — account created with the default Basic plan',
  },
];
export const profileMessages: ProfileMessage[] = [
  {
    id: 'message-1',
    author: 'Emma Wilson',
    text: 'Hi! I saw your Organic Cotton T-Shirt on Instagram. Do you have it in sage green?',
    time: '10:23 AM, Jul 28',
    outgoing: false,
  },
  {
    id: 'message-2',
    author: 'Olaf Rivera · Admin',
    text: 'Hi Emma! Yes, we do have the sage green in stock. Would you like me to send you some photos?',
    time: '10:25 AM',
    outgoing: true,
  },
  {
    id: 'message-3',
    author: 'Emma Wilson',
    text: 'Yes please! Also, what sizes are available?',
    time: '10:26 AM, Jul 28',
    outgoing: false,
  },
];
export const profileNotes: ProfileMessage[] = [
  {
    id: 'note-1',
    author: 'Olaf Rivera · Admin',
    text: 'Customer is asking about a size exchange. Check if we have XL in stock before responding.',
    time: 'Jul 28, 2027 · 10:15 AM',
    outgoing: false,
  },
  {
    id: 'note-2',
    author: 'Olaf Rivera · Admin',
    text: 'XL is available. I’ve prepared a return label. Go ahead and offer the exchange.',
    time: 'Jul 28, 2027 · 10:20 AM',
    outgoing: false,
  },
];
