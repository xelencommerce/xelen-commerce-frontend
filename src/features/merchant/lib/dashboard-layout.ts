import type {
  DashboardSection,
  MerchantView,
  SectionId,
  WidgetId,
} from '../types/dashboard';
export const widgetNames: Record<WidgetId, string> = {
  'store-link': 'My store link',
  channels: 'Performance by share link',
  'revenue-kpis': 'Revenue KPIs',
  'revenue-chart': 'Revenue Over Time',
  'revenue-category': 'Revenue by Offer Type',
  'activity-chart': 'Orders over time',
  'activity-stats': 'Order statistics',
  appointments: 'Upcoming appointments',
  funnel: 'Booking funnel',
  offers: 'Top offers',
  'customer-total': 'Total unique customers',
  'customer-returning': 'New vs. returning customers',
  'customer-acquisition': 'Customer acquisition',
  'conversion-store': 'Store conversion',
  'conversion-cart': 'Add-to-cart rate',
  'conversion-checkout': 'Checkout abandonment',
  'conversion-trend': 'Conversion trend',
  inbox: 'Unified inbox',
  leads: 'Leads pipeline',
  'payment-kpis': 'Payment statistics',
  'support-kpis': 'Support metrics',
  'support-history': 'Recent history',
  calendar: 'Calendar view',
  segments: 'Customer segments',
};
export function defaultLayout(view: MerchantView): DashboardSection[] {
  const sections: DashboardSection[] = [
    {
      id: 'channels',
      label: 'Store Link & Channels',
      enabled: true,
      widgets: ['store-link', 'channels'],
    },
    {
      id: 'revenue',
      label: 'Revenue',
      enabled: true,
      widgets: ['revenue-kpis', 'revenue-chart', 'revenue-category'],
    },
    {
      id: 'activity',
      label:
        view === 'bookings'
          ? 'Bookings'
          : view === 'digital'
            ? 'Sales & access'
            : 'Orders',
      enabled: true,
      widgets: [
        'activity-chart',
        'activity-stats',
        ...(view === 'bookings'
          ? (['appointments', 'funnel'] as const)
          : view === 'digital'
            ? (['offers'] as const)
            : []),
      ],
    },
  ];
  if (view === 'retail')
    sections.push(
      {
        id: 'customers',
        label: 'Customers',
        enabled: true,
        widgets: [
          'customer-total',
          'customer-returning',
          'customer-acquisition',
        ],
      },
      {
        id: 'conversion',
        label: 'Conversion',
        enabled: true,
        widgets: [
          'conversion-store',
          'conversion-cart',
          'conversion-checkout',
          'conversion-trend',
        ],
      },
    );
  const inbox: DashboardSection = {
    id: 'inbox',
    label: 'Inbox & Leads',
    enabled: true,
    widgets: ['inbox', 'leads'],
  };
  const payment: DashboardSection = {
    id: 'payment',
    label: 'Payment Health',
    enabled: true,
    widgets: ['payment-kpis'],
  };
  if (view === 'bookings') sections.push(payment, inbox);
  else sections.push(inbox, payment);
  sections.push({
    id: 'support',
    label: 'Support Summary',
    enabled: view === 'retail',
    widgets: ['support-kpis', 'support-history'],
  });
  return sections;
}
export function moveSection(
  sections: DashboardSection[],
  id: SectionId,
  direction: -1 | 1,
): DashboardSection[] {
  const index = sections.findIndex((section) => section.id === id),
    target = index + direction;
  if (index < 0 || target < 0 || target >= sections.length) return sections;
  const next = [...sections];
  [next[index], next[target]] = [next[target]!, next[index]!];
  return next;
}
export const availableWidgets: {
  id: WidgetId;
  section: SectionId;
  category: string;
  description: string;
}[] = [
  {
    id: 'calendar',
    section: 'activity',
    category: 'Bookings',
    description: 'Week view of upcoming appointments',
  },
  {
    id: 'conversion-store',
    section: 'conversion',
    category: 'Sales',
    description: 'Visitors vs purchases, 6-month history',
  },
  {
    id: 'customer-acquisition',
    section: 'customers',
    category: 'CRM',
    description: 'New customers over time, by source',
  },
  {
    id: 'segments',
    section: 'customers',
    category: 'CRM',
    description: 'Top segments and their revenue',
  },
];
export function addWidget(
  sections: DashboardSection[],
  id: WidgetId,
  sectionId: SectionId,
): DashboardSection[] {
  if (sections.some((section) => section.widgets.includes(id)))
    return sections.map((section) =>
      section.widgets.includes(id) ? { ...section, enabled: true } : section,
    );
  if (sections.some((section) => section.id === sectionId))
    return sections.map((section) =>
      section.id === sectionId
        ? { ...section, enabled: true, widgets: [...section.widgets, id] }
        : section,
    );
  return [
    ...sections,
    {
      id: sectionId,
      label: sectionId === 'conversion' ? 'Conversion' : 'Customers',
      enabled: true,
      widgets: [id],
    },
  ];
}
