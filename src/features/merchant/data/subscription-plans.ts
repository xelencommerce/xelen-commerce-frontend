export const subscriptionPlans = [
  {
    name: 'Basic',
    price: '$49.00',
    features: [
      'Contacts and leads',
      'Storefront and payment links',
      'Sales and conversion reports',
    ],
  },
  {
    name: 'Pro',
    price: '$149.00',
    features: [
      'Everything in Basic',
      'Sales pipeline and conversations',
      'Revenue analytics and AI agent',
    ],
  },
  {
    name: 'Premium',
    price: '$299.00',
    features: [
      'Everything in Pro',
      'Services, bookings and memberships',
      'All automation features',
    ],
  },
] as const;
